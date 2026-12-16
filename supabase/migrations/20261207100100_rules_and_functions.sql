-- CivicPulse core schema, part 2 of 3: rules.
-- Everything that must always be true lives here, in the database, because the
-- Supabase API is public: anyone can skip our Next.js code and call it directly.
--
-- Conventions:
--   * "security definer" functions run with the owner's rights, so each one sets
--     search_path = '' and refers to every object by its full schema name.
--   * Functions in "private" are helpers (not callable from a browser).
--   * Functions in "public" are the only way to create reports, change statuses
--     and change roles. Each is granted to signed-in users only.

-- ---------------------------------------------------------------------------
-- Small helpers
-- ---------------------------------------------------------------------------
create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger reports_set_updated_at before update on public.reports
  for each row execute function private.set_updated_at();
create trigger app_settings_set_updated_at before update on public.app_settings
  for each row execute function private.set_updated_at();

-- "(select auth.uid())" lets Postgres evaluate the user once per query.
create function private.staff_role() returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select role from public.user_roles where user_id = (select auth.uid())
$$;

create function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()))
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  )
$$;

create function private.is_suspended() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select is_suspended from public.profiles where id = (select auth.uid())),
    false
  )
$$;

-- A report the public can see (not hidden, not rejected).
create function private.report_is_visible(p_report_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.reports r
    where r.id = p_report_id and not r.is_hidden and r.status <> 'rejected'
  )
$$;

-- A visible report that was not written by the current user.
create function private.report_is_confirmable(p_report_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.reports r
    where r.id = p_report_id and not r.is_hidden and r.status <> 'rejected'
      and r.reporter_id is distinct from (select auth.uid())
  )
$$;

-- ---------------------------------------------------------------------------
-- The status lifecycle, as data. The TypeScript copy in
-- src/features/status/rules.ts must match this table (a test will check it).
--   staff    = moderators and administrators
--   resident = the person who wrote the report
--   system   = automatic, when enough confirmations arrive
-- ---------------------------------------------------------------------------
create function private.status_transition_allowed(
  p_old public.report_status, p_new public.report_status, p_kind text
) returns boolean
language sql immutable set search_path = '' as $$
  select exists (
    select 1
    from (values
      ('submitted',           'under_review',        'staff'),
      ('submitted',           'rejected',            'staff'),
      ('under_review',        'acknowledged',        'staff'),
      ('under_review',        'rejected',            'staff'),
      ('community_confirmed', 'acknowledged',        'staff'),
      ('community_confirmed', 'rejected',            'staff'),
      ('acknowledged',        'in_progress',         'staff'),
      ('acknowledged',        'resolved',            'staff'),
      ('in_progress',         'resolved',            'staff'),
      ('resolved',            'reopened',            'staff'),
      ('reopened',            'under_review',        'staff'),
      ('reopened',            'in_progress',         'staff'),
      ('reopened',            'resolved',            'staff'),
      ('rejected',            'under_review',        'staff'),
      ('resolved',            'reopened',            'resident'),
      ('submitted',           'community_confirmed', 'system'),
      ('under_review',        'community_confirmed', 'system')
    ) as t (from_status, to_status, kind)
    where t.from_status = p_old::text
      and t.to_status = p_new::text
      and t.kind = p_kind
  )
$$;

-- ---------------------------------------------------------------------------
-- New account -> profile row. Runs inside Supabase's own sign-up transaction,
-- so a sign-up can never exist without its profile.
-- ---------------------------------------------------------------------------
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 50);
begin
  if char_length(v_name) < 2 then
    v_name := 'Resident';
  end if;
  insert into public.profiles (id, display_name) values (new.id, v_name);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Confirmations: guard before, count after.
-- ---------------------------------------------------------------------------
create function private.guard_confirmation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_report public.reports;
  v_limit integer;
begin
  select * into v_report from public.reports where id = new.report_id;
  if not found or v_report.is_hidden or v_report.status = 'rejected' then
    raise exception 'This report is not available for confirmation.';
  end if;
  if v_report.reporter_id = new.user_id then
    raise exception 'You cannot confirm your own report.';
  end if;

  select confirmations_per_day into v_limit from public.app_settings;
  if (
    select count(*) from public.report_confirmations
    where user_id = new.user_id and created_at > now() - interval '1 day'
  ) >= v_limit then
    raise exception 'Daily confirmation limit reached. Please try again tomorrow.';
  end if;
  return new;
end $$;

create trigger report_confirmations_guard before insert on public.report_confirmations
  for each row execute function private.guard_confirmation();

-- Keeps reports.confirmation_count correct, and promotes a report to
-- "community_confirmed" once enough residents confirm it. Confirmations are
-- community evidence, so this never skips past moderator-controlled statuses.
create function private.apply_confirmation_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
  v_status public.report_status;
  v_threshold integer;
begin
  if tg_op = 'INSERT' then
    update public.reports
      set confirmation_count = confirmation_count + 1
      where id = new.report_id
      returning confirmation_count, status into v_count, v_status;

    select confirmation_threshold into v_threshold from public.app_settings;
    if v_status in ('submitted', 'under_review') and v_count >= v_threshold then
      update public.reports set status = 'community_confirmed' where id = new.report_id;
      insert into public.report_updates (report_id, actor_kind, previous_status, new_status, note)
      values (
        new.report_id, 'system', v_status, 'community_confirmed',
        format('%s confirmations reached', v_count)
      );
    end if;
    return new;
  end if;

  update public.reports
    set confirmation_count = greatest(confirmation_count - 1, 0)
    where id = old.report_id;
  return old;
end $$;

create trigger report_confirmations_count after insert or delete on public.report_confirmations
  for each row execute function private.apply_confirmation_change();

-- At most three photos per report.
create function private.limit_report_images() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.report_images where report_id = new.report_id) >= 3 then
    raise exception 'A report can have at most 3 photos.';
  end if;
  return new;
end $$;

create trigger report_images_limit before insert on public.report_images
  for each row execute function private.limit_report_images();

-- ---------------------------------------------------------------------------
-- RPC: create a report. The only way to insert one.
-- ---------------------------------------------------------------------------
create function public.create_report(
  p_title text,
  p_description text,
  p_category_slug text,
  p_lat double precision,
  p_lng double precision,
  p_suburb text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_category smallint;
  v_limit integer;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Sign in required.';
  end if;
  if private.is_suspended() then
    raise exception 'Your account is suspended.';
  end if;

  select reports_per_day into v_limit from public.app_settings;
  if (
    select count(*) from public.reports
    where reporter_id = v_user and created_at > now() - interval '1 day'
  ) >= v_limit then
    raise exception 'Daily report limit reached. Please try again tomorrow.';
  end if;

  select id into v_category from public.categories where slug = p_category_slug and is_active;
  if v_category is null then
    raise exception 'Unknown category.';
  end if;

  -- A rough bounding box around South Africa. Widen it when the product does.
  if p_lat is null or p_lng is null
     or p_lat not between -35.0 and -21.5
     or p_lng not between 16.0 and 33.5 then
    raise exception 'The location must be inside South Africa.';
  end if;

  insert into public.reports (reporter_id, category_id, title, description, location, suburb)
  values (
    v_user,
    v_category,
    btrim(p_title),
    btrim(p_description),
    extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
    nullif(btrim(p_suburb), '')
  )
  returning id into v_id;

  insert into public.report_updates (report_id, actor_id, actor_kind, previous_status, new_status)
  values (v_id, v_user, 'resident', null, 'submitted');

  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- RPC: change a report's status, and write the timeline entry, in one step.
-- ---------------------------------------------------------------------------
create function public.change_report_status(
  p_report_id uuid,
  p_new_status public.report_status,
  p_note text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_role public.staff_role := private.staff_role();
  v_report public.reports;
  v_kind text;
  v_actor public.actor_kind;
  v_note text := nullif(btrim(p_note), '');
  v_window integer;
begin
  if v_user is null then
    raise exception 'Sign in required.';
  end if;
  if private.is_suspended() then
    raise exception 'Your account is suspended.';
  end if;
  if v_note is not null and char_length(v_note) > 500 then
    raise exception 'The note must be 500 characters or fewer.';
  end if;

  select * into v_report from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'Report not found.';
  end if;

  -- Who is acting? Staff first; otherwise only the report's own author.
  if v_role is not null then
    v_kind := 'staff';
    v_actor := v_role::text::public.actor_kind;
  elsif v_report.reporter_id = v_user and not v_report.is_hidden then
    v_kind := 'resident';
    v_actor := 'resident';
  else
    raise exception 'You are not allowed to change this report.';
  end if;

  if not private.status_transition_allowed(v_report.status, p_new_status, v_kind) then
    raise exception 'That status change is not allowed.';
  end if;

  if v_kind = 'resident' then
    select reopen_window_days into v_window from public.app_settings;
    if v_report.resolved_at is null
       or v_report.resolved_at < now() - make_interval(days => v_window) then
      raise exception 'This report can no longer be reopened.';
    end if;
  end if;

  -- "Acknowledged" must say where the information came from, so a moderator
  -- note can never be mistaken for an official statement.
  if v_kind = 'staff' and p_new_status in ('acknowledged', 'rejected') and v_note is null then
    raise exception 'A note is required for this status.';
  end if;

  update public.reports
    set status = p_new_status,
        resolved_at = case
          when p_new_status = 'resolved' then now()
          when p_new_status = 'reopened' then null
          else resolved_at
        end
    where id = p_report_id;

  insert into public.report_updates (report_id, actor_id, actor_kind, previous_status, new_status, note)
  values (p_report_id, v_user, v_actor, v_report.status, p_new_status, v_note);
end $$;

-- ---------------------------------------------------------------------------
-- RPC: give or remove a staff role. Administrators only, never on themselves
-- (so there is always at least one administrator left).
-- ---------------------------------------------------------------------------
create function public.set_user_role(
  p_user_id uuid,
  p_role public.staff_role default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if not private.is_admin() then
    raise exception 'Only administrators can change roles.';
  end if;
  if p_user_id = v_actor then
    raise exception 'You cannot change your own role.';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'User not found.';
  end if;

  if p_role is null then
    delete from public.user_roles where user_id = p_user_id;
  else
    insert into public.user_roles (user_id, role, granted_by)
    values (p_user_id, p_role, v_actor)
    on conflict (user_id) do update
      set role = excluded.role, granted_by = excluded.granted_by, granted_at = now();
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id, details)
  values (v_actor, 'set_user_role', 'user', p_user_id::text, jsonb_build_object('role', p_role));
end $$;

-- ---------------------------------------------------------------------------
-- Who may run which function. Postgres lets everyone (PUBLIC) execute new
-- functions, so each one is locked down explicitly.
-- ---------------------------------------------------------------------------
revoke all on function
  private.set_updated_at(),
  private.staff_role(),
  private.is_staff(),
  private.is_admin(),
  private.is_suspended(),
  private.report_is_visible(uuid),
  private.report_is_confirmable(uuid),
  private.status_transition_allowed(public.report_status, public.report_status, text),
  private.handle_new_user(),
  private.guard_confirmation(),
  private.apply_confirmation_change(),
  private.limit_report_images()
from public, anon, authenticated;

-- Row-level-security policies call these as the signed-in user.
grant execute on function
  private.staff_role(),
  private.is_staff(),
  private.is_admin(),
  private.is_suspended(),
  private.report_is_visible(uuid),
  private.report_is_confirmable(uuid)
to authenticated;

revoke all on function
  public.create_report(text, text, text, double precision, double precision, text),
  public.change_report_status(uuid, public.report_status, text),
  public.set_user_role(uuid, public.staff_role)
from public, anon;

grant execute on function
  public.create_report(text, text, text, double precision, double precision, text),
  public.change_report_status(uuid, public.report_status, text),
  public.set_user_role(uuid, public.staff_role)
to authenticated;
