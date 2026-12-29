-- Phase 8: the database functions behind the moderator and administrator screens.
--
-- Like create_report() and change_report_status(), these are the ONLY way to do
-- these things: browsers have no direct write access to the tables involved. Each
-- function checks the caller's role itself, so the rule holds no matter what the
-- website sends. Each one that changes something also writes to the audit log.
--
-- Moderators (and administrators) may: review photos, hide or unhide a report,
-- and resolve flags. Only administrators may suspend or restore an account.

-- ---------------------------------------------------------------------------
-- Approve or reject a photo. Approved photos become public.
-- ---------------------------------------------------------------------------
create function public.review_photo(
  p_image_id uuid,
  p_state public.image_review_state
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_report uuid;
begin
  if v_user is null or not private.is_staff() then
    raise exception 'Moderators only.';
  end if;
  if private.is_suspended() then
    raise exception 'Your account is suspended.';
  end if;
  if p_state not in ('approved', 'rejected') then
    raise exception 'A photo can only be approved or rejected.';
  end if;

  update public.report_images set review_state = p_state
    where id = p_image_id
    returning report_id into v_report;
  if not found then
    raise exception 'Photo not found.';
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id, details)
  values (v_user, 'review_photo', 'report_image', p_image_id::text,
          jsonb_build_object('state', p_state, 'report_id', v_report));
end $$;

-- ---------------------------------------------------------------------------
-- Hide a report from the public (or show it again). A reason is required to
-- hide, and is shown to the reporter on their dashboard.
-- ---------------------------------------------------------------------------
create function public.set_report_hidden(
  p_report_id uuid,
  p_hidden boolean,
  p_reason text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_reason text := nullif(btrim(p_reason), '');
begin
  if v_user is null or not private.is_staff() then
    raise exception 'Moderators only.';
  end if;
  if private.is_suspended() then
    raise exception 'Your account is suspended.';
  end if;
  if p_hidden and (v_reason is null or char_length(v_reason) < 5) then
    raise exception 'Give a reason of at least 5 characters.';
  end if;
  if v_reason is not null and char_length(v_reason) > 500 then
    raise exception 'The reason must be 500 characters or fewer.';
  end if;

  update public.reports
    set is_hidden = p_hidden,
        hidden_reason = case when p_hidden then v_reason else null end
    where id = p_report_id;
  if not found then
    raise exception 'Report not found.';
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id, details)
  values (v_user, case when p_hidden then 'hide_report' else 'unhide_report' end,
          'report', p_report_id::text, jsonb_build_object('reason', v_reason));
end $$;

-- ---------------------------------------------------------------------------
-- Mark a resident's flag as dealt with.
-- ---------------------------------------------------------------------------
create function public.resolve_flag(p_flag_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null or not private.is_staff() then
    raise exception 'Moderators only.';
  end if;
  if private.is_suspended() then
    raise exception 'Your account is suspended.';
  end if;

  update public.report_flags
    set resolved_at = now(), resolved_by = v_user
    where id = p_flag_id and resolved_at is null;
  if not found then
    raise exception 'Flag not found or already resolved.';
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id)
  values (v_user, 'resolve_flag', 'report_flag', p_flag_id::text);
end $$;

-- ---------------------------------------------------------------------------
-- Suspend or restore an account. Administrators only, never on themselves.
-- A suspended account can still log in and read, but cannot report, confirm,
-- flag or change statuses (the other functions check is_suspended()).
-- ---------------------------------------------------------------------------
create function public.set_user_suspended(
  p_user_id uuid,
  p_suspended boolean
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if not private.is_admin() then
    raise exception 'Only administrators can suspend accounts.';
  end if;
  if p_user_id = v_actor then
    raise exception 'You cannot suspend your own account.';
  end if;

  update public.profiles set is_suspended = p_suspended where id = p_user_id;
  if not found then
    raise exception 'User not found.';
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id, details)
  values (v_actor, case when p_suspended then 'suspend_user' else 'restore_user' end,
          'user', p_user_id::text, '{}'::jsonb);
end $$;

-- ---------------------------------------------------------------------------
-- Numbers for the staff overview, computed by the database from the real tables.
-- ---------------------------------------------------------------------------
create function public.staff_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then
    raise exception 'Moderators only.';
  end if;

  return jsonb_build_object(
    'total', (select count(*) from public.reports),
    'by_status', coalesce(
      (select jsonb_object_agg(status::text, n)
         from (select status, count(*) as n from public.reports group by status) s),
      '{}'::jsonb),
    'pending_photos', (select count(*) from public.report_images where review_state = 'pending'),
    'open_flags', (select count(*) from public.report_flags where resolved_at is null),
    'last_7_days', (select count(*) from public.reports where created_at > now() - interval '7 days'),
    'by_category', coalesce(
      (select jsonb_agg(jsonb_build_object('name', name, 'count', n) order by n desc, name)
         from (select c.name, count(*) as n
                 from public.reports r join public.categories c on c.id = r.category_id
                group by c.name) x),
      '[]'::jsonb),
    'by_area', coalesce(
      (select jsonb_agg(jsonb_build_object('area', area, 'count', n) order by n desc, area)
         from (select coalesce(nullif(btrim(suburb), ''), 'Not given') as area, count(*) as n
                 from public.reports group by 1 order by n desc, area limit 8) y),
      '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------------------
-- Who may run them: signed-in users only (each function then checks the role).
-- ---------------------------------------------------------------------------
revoke all on function
  public.review_photo(uuid, public.image_review_state),
  public.set_report_hidden(uuid, boolean, text),
  public.resolve_flag(uuid),
  public.set_user_suspended(uuid, boolean),
  public.staff_overview()
from public, anon;

grant execute on function
  public.review_photo(uuid, public.image_review_state),
  public.set_report_hidden(uuid, boolean, text),
  public.resolve_flag(uuid),
  public.set_user_suspended(uuid, boolean),
  public.staff_overview()
to authenticated;
