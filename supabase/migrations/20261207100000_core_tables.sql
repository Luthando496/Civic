-- CivicPulse core schema, part 1 of 3: tables, indexes and reference data.
-- Part 2 adds rules (functions and triggers); part 3 adds security (RLS).
-- Nothing here is safe to use on its own: run all three, in order.

-- ---------------------------------------------------------------------------
-- Extensions and schemas
-- ---------------------------------------------------------------------------
create extension if not exists postgis with schema extensions;

-- Helper functions live in "private". Only "public" is exposed through the
-- Supabase API, so nothing in "private" can be called directly by a browser.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Supabase grants new public tables to the API roles by default. We want the
-- opposite: nothing is reachable until a migration grants it on purpose.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Enumerated types
-- ---------------------------------------------------------------------------
create type public.report_status as enum (
  'submitted', 'under_review', 'community_confirmed', 'acknowledged',
  'in_progress', 'resolved', 'rejected', 'reopened'
);

-- Residents are the default and need no row. Only elevated roles are stored.
create type public.staff_role as enum ('moderator', 'admin');

create type public.image_review_state as enum ('pending', 'approved', 'rejected');

-- Who made a status change. Stored on the timeline so it survives account deletion.
create type public.actor_kind as enum ('resident', 'moderator', 'admin', 'system');

-- ---------------------------------------------------------------------------
-- profiles: one row per account. Email and password stay in auth.users.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 50),
  suburb text check (suburb is null or char_length(suburb) <= 80),
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- user_roles: who is a moderator or administrator. Kept apart from profiles so
-- that a user editing their own profile can never touch their role.
-- ---------------------------------------------------------------------------
create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.staff_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- categories: a table, not an enum, so adding one is a single insert.
-- ---------------------------------------------------------------------------
create table public.categories (
  id smallint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  sort_order smallint not null default 0,
  is_active boolean not null default true
);

-- ---------------------------------------------------------------------------
-- reports: one reported problem.
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  -- Short human-friendly number, shown as "CP-1001".
  number bigint generated always as identity (start with 1001) unique,
  -- Set to null (not deleted) if the reporter deletes their account.
  reporter_id uuid references auth.users (id) on delete set null,
  category_id smallint not null references public.categories (id),
  title text not null check (char_length(title) between 5 and 100),
  description text not null check (char_length(description) between 20 and 2000),
  location extensions.geography(Point, 4326) not null,
  suburb text check (suburb is null or char_length(suburb) <= 80),
  status public.report_status not null default 'submitted',
  -- Maintained by a trigger. Never written by the application.
  confirmation_count integer not null default 0 check (confirmation_count >= 0),
  -- Moderators can hide a report from the public without deleting it.
  is_hidden boolean not null default false,
  hidden_reason text check (hidden_reason is null or char_length(hidden_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index reports_location_idx on public.reports using gist (location);
create index reports_status_idx on public.reports (status);
create index reports_category_idx on public.reports (category_id);
create index reports_reporter_idx on public.reports (reporter_id);
create index reports_suburb_idx on public.reports (lower(suburb));
-- The public list is "newest first, not hidden, not rejected".
create index reports_public_recent_idx on public.reports (created_at desc)
  where not is_hidden and status <> 'rejected';

-- ---------------------------------------------------------------------------
-- report_images: photos. Files live in Supabase Storage; this stores paths.
-- ---------------------------------------------------------------------------
create table public.report_images (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  storage_path text not null unique,
  thumbnail_path text,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  position smallint not null default 0,
  -- Photos are shown publicly only once a moderator approves them.
  review_state public.image_review_state not null default 'pending',
  created_at timestamptz not null default now()
);

create index report_images_report_idx on public.report_images (report_id);

-- ---------------------------------------------------------------------------
-- report_confirmations: "I see this too". The primary key makes a second
-- confirmation by the same person impossible, whatever the application does.
-- ---------------------------------------------------------------------------
create table public.report_confirmations (
  report_id uuid not null references public.reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);

create index report_confirmations_user_idx on public.report_confirmations (user_id);

-- ---------------------------------------------------------------------------
-- report_updates: the timeline. Append-only: written by database functions
-- only, never edited or deleted.
-- ---------------------------------------------------------------------------
create table public.report_updates (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  actor_kind public.actor_kind not null,
  previous_status public.report_status,
  new_status public.report_status not null,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create index report_updates_report_idx on public.report_updates (report_id, created_at);

-- ---------------------------------------------------------------------------
-- report_flags: residents flagging inappropriate content for moderators.
-- ---------------------------------------------------------------------------
create table public.report_flags (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  flagged_by uuid references auth.users (id) on delete set null,
  reason text not null check (char_length(reason) between 5 and 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null
);

-- One flag per person per report, while their account exists.
create unique index report_flags_one_per_user_idx
  on public.report_flags (report_id, flagged_by) where flagged_by is not null;
create index report_flags_open_idx on public.report_flags (created_at) where resolved_at is null;

-- ---------------------------------------------------------------------------
-- app_settings: a single row of platform settings. "id boolean ... check (id)"
-- makes a second row impossible.
-- ---------------------------------------------------------------------------
create table public.app_settings (
  id boolean primary key default true check (id),
  confirmation_threshold integer not null default 3 check (confirmation_threshold >= 1),
  reopen_window_days integer not null default 30 check (reopen_window_days >= 1),
  reports_per_day integer not null default 5 check (reports_per_day >= 1),
  confirmations_per_day integer not null default 30 check (confirmations_per_day >= 1),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- audit_log: a record of sensitive staff actions, such as role changes.
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_created_idx on public.audit_log (created_at desc);

-- ---------------------------------------------------------------------------
-- Reference data (not demo data): the categories from the product brief and
-- the default settings.
-- ---------------------------------------------------------------------------
insert into public.categories (slug, name, sort_order) values
  ('water-sanitation', 'Water and Sanitation', 1),
  ('electricity', 'Electricity', 2),
  ('roads-potholes', 'Roads and Potholes', 3),
  ('waste-management', 'Waste Management', 4),
  ('streetlights', 'Streetlights', 5),
  ('public-infrastructure', 'Public Infrastructure', 6),
  ('other', 'Other', 7);

insert into public.app_settings default values;
