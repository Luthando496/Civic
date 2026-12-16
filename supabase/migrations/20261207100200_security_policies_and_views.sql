-- CivicPulse core schema, part 3 of 3: security.
--
-- Two layers protect every table:
--   1. GRANTS say which roles may touch the table at all, and which columns.
--   2. ROW LEVEL SECURITY (RLS) policies say which rows each user may see or change.
-- A table with RLS enabled and no matching policy returns nothing, so a missing
-- policy fails closed (nobody gets access), never open.
--
-- Roles: "anon" is a visitor who is not signed in; "authenticated" is anyone
-- signed in. Moderators and administrators are authenticated users with a row in
-- user_roles. Only "authenticated" ever gets write access, and only to the
-- tables below. Reports, timeline entries and roles have NO direct write access:
-- they change only through the functions in part 2.

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.reports enable row level security;
alter table public.report_images enable row level security;
alter table public.report_confirmations enable row level security;
alter table public.report_updates enable row level security;
alter table public.report_flags enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_log enable row level security;

-- Start from nothing, then grant on purpose.
revoke all on
  public.profiles, public.user_roles, public.categories, public.reports,
  public.report_images, public.report_confirmations, public.report_updates,
  public.report_flags, public.app_settings, public.audit_log
from anon, authenticated;

-- ---------------------------------------------------------------------------
-- profiles: you can read and edit your own; staff can read everyone's.
-- Only display_name and suburb are editable. is_suspended is not.
-- ---------------------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (display_name, suburb) on public.profiles to authenticated;

create policy "Read own profile, or any profile as staff"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_staff()));

create policy "Update own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- user_roles: read-only for everyone. Changes go through set_user_role().
-- ---------------------------------------------------------------------------
grant select on public.user_roles to authenticated;

create policy "Read own role, or all roles as admin"
  on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- categories: public reference data.
-- ---------------------------------------------------------------------------
grant select on public.categories to anon, authenticated;

create policy "Anyone can read active categories"
  on public.categories for select to anon, authenticated
  using (is_active);

create policy "Staff can read every category"
  on public.categories for select to authenticated
  using ((select private.is_staff()));

-- ---------------------------------------------------------------------------
-- reports: the table itself is private. Visitors read the public_reports view
-- (below); residents read their own rows; staff read everything. No one can
-- insert or update directly: create_report() and change_report_status() do it.
-- ---------------------------------------------------------------------------
grant select on public.reports to authenticated;

create policy "Read own reports, or all reports as staff"
  on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.is_staff()));

-- ---------------------------------------------------------------------------
-- report_images: the owner sees their own photos (including pending ones);
-- staff see all. The public sees approved photos through a view. Photos are
-- added by trusted server code in Phase 4, not directly by browsers.
-- ---------------------------------------------------------------------------
grant select on public.report_images to authenticated;

create policy "Read photos of own reports, or all photos as staff"
  on public.report_images for select to authenticated
  using (
    (select private.is_staff())
    or exists (
      select 1 from public.reports r
      where r.id = report_images.report_id and r.reporter_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- report_confirmations: confirm and un-confirm as yourself. The insert policy
-- repeats the main rules; the trigger in part 2 enforces them again, so the
-- rules hold even for code that bypasses RLS.
-- ---------------------------------------------------------------------------
grant select, insert, delete on public.report_confirmations to authenticated;

create policy "Read own confirmations, or all as staff"
  on public.report_confirmations for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));

create policy "Confirm as yourself"
  on public.report_confirmations for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and not (select private.is_suspended())
    and (select private.report_is_confirmable(report_id))
  );

create policy "Remove your own confirmation"
  on public.report_confirmations for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- report_updates (the timeline): read-only. Owners see their reports' history;
-- staff see all; the public sees it through a view.
-- ---------------------------------------------------------------------------
grant select on public.report_updates to authenticated;

create policy "Read timeline of own reports, or all as staff"
  on public.report_updates for select to authenticated
  using (
    (select private.is_staff())
    or exists (
      select 1 from public.reports r
      where r.id = report_updates.report_id and r.reporter_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- report_flags: any signed-in resident may flag a visible report; only staff
-- can read flags.
-- ---------------------------------------------------------------------------
grant select, insert on public.report_flags to authenticated;

create policy "Flag a report as yourself"
  on public.report_flags for insert to authenticated
  with check (
    flagged_by = (select auth.uid())
    and not (select private.is_suspended())
    and (select private.report_is_visible(report_id))
  );

create policy "Staff read flags"
  on public.report_flags for select to authenticated
  using ((select private.is_staff()));

-- ---------------------------------------------------------------------------
-- app_settings and audit_log: administrators can read; nothing writes directly.
-- ---------------------------------------------------------------------------
grant select on public.app_settings, public.audit_log to authenticated;

create policy "Admins read settings"
  on public.app_settings for select to authenticated
  using ((select private.is_admin()));

create policy "Admins read the audit log"
  on public.audit_log for select to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Public views. These are what visitors and public pages read. They list only
-- safe columns: never reporter_id, email, or anything about who wrote a report.
--
-- security_invoker = false (the default, stated here on purpose) means a view
-- runs with its owner's rights, so it can read tables the visitor cannot. That
-- is exactly how it can show safe columns of private rows. It also means each
-- view's WHERE clause is the security boundary. Supabase's checker flags this
-- pattern; it is intentional here. Review these three clauses with care.
-- ---------------------------------------------------------------------------
create view public.public_reports with (security_invoker = false) as
select
  r.id,
  'CP-' || r.number::text as code,
  r.title,
  r.description,
  c.slug as category_slug,
  c.name as category_name,
  r.suburb,
  r.status,
  r.confirmation_count,
  (
    select count(*) from public.report_images i
    where i.report_id = r.id and i.review_state = 'approved'
  )::integer as photo_count,
  extensions.st_y(r.location::extensions.geometry) as latitude,
  extensions.st_x(r.location::extensions.geometry) as longitude,
  r.created_at
from public.reports r
join public.categories c on c.id = r.category_id
where not r.is_hidden and r.status <> 'rejected';

create view public.public_report_images with (security_invoker = false) as
select i.id, i.report_id, i.storage_path, i.thumbnail_path, i.width, i.height, i.position
from public.report_images i
where i.review_state = 'approved'
  and i.report_id in (select id from public.public_reports);

create view public.public_report_updates with (security_invoker = false) as
select u.id, u.report_id, u.previous_status, u.new_status, u.actor_kind, u.note, u.created_at
from public.report_updates u
where u.report_id in (select id from public.public_reports);

revoke all on public.public_reports, public.public_report_images, public.public_report_updates
  from anon, authenticated;
grant select on public.public_reports, public.public_report_images, public.public_report_updates
  to anon, authenticated;
