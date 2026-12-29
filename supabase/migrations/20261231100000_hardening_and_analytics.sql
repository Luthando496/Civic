-- Phase 9: security hardening and the staff analytics numbers.
--
-- 1. staff_analytics(): every number on /staff/analytics, computed by the
--    database from the real tables. Staff only. Hidden reports are left out so
--    spam does not distort the picture.
-- 2. Indexes on the foreign keys the Supabase advisor flagged.
-- 3. One read policy per role on categories (the advisor warned that two
--    overlapping policies are evaluated for every read).
-- 4. A daily limit on flags, like the limits on reports and confirmations, so
--    one account cannot flood the moderators' queue.

-- ---------------------------------------------------------------------------
-- 1. Analytics
-- ---------------------------------------------------------------------------
create function public.staff_analytics() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then
    raise exception 'Moderators only.';
  end if;

  return jsonb_build_object(
    'total', (select count(*) from public.reports where not is_hidden),
    'unresolved', (select count(*) from public.reports
                    where not is_hidden and status not in ('resolved', 'rejected')),

    -- Reports submitted per week, last 12 weeks (weeks with none show 0).
    'weekly', (
      select coalesce(jsonb_agg(jsonb_build_object('week', w.week, 'count', coalesce(c.n, 0)) order by w.week), '[]'::jsonb)
        from (select d::date as week
                from generate_series(date_trunc('week', now()) - interval '11 weeks',
                                     date_trunc('week', now()), interval '1 week') d) w
        left join (select date_trunc('week', created_at)::date as week, count(*) as n
                     from public.reports where not is_hidden group by 1) c using (week)
    ),

    -- Reports per category, and how many of those are still unresolved.
    'by_category', coalesce((
      select jsonb_agg(jsonb_build_object('name', name, 'total', total, 'unresolved', unresolved)
                       order by total desc, name)
        from (select c.name,
                     count(*) as total,
                     count(*) filter (where r.status not in ('resolved', 'rejected')) as unresolved
                from public.reports r join public.categories c on c.id = r.category_id
               where not r.is_hidden
               group by c.name) x
    ), '[]'::jsonb),

    -- Reports per suburb (top 10), as typed by the reporter.
    'by_area', coalesce((
      select jsonb_agg(jsonb_build_object('area', area, 'count', n) order by n desc, area)
        from (select coalesce(nullif(btrim(suburb), ''), 'Not given') as area, count(*) as n
                from public.reports where not is_hidden
               group by 1 order by n desc, area limit 10) y
    ), '[]'::jsonb),

    -- How many reports are in each status.
    'by_status', coalesce((
      select jsonb_agg(jsonb_build_object('status', status::text, 'count', n) order by n desc, status)
        from (select status, count(*) as n from public.reports where not is_hidden group by status) s
    ), '[]'::jsonb),

    -- How long unresolved reports have been waiting.
    'unresolved_age', jsonb_build_object(
      'under_7_days',  (select count(*) from public.reports where not is_hidden and status not in ('resolved','rejected') and created_at >= now() - interval '7 days'),
      'days_7_to_30',  (select count(*) from public.reports where not is_hidden and status not in ('resolved','rejected') and created_at <  now() - interval '7 days'  and created_at >= now() - interval '30 days'),
      'days_30_to_90', (select count(*) from public.reports where not is_hidden and status not in ('resolved','rejected') and created_at <  now() - interval '30 days' and created_at >= now() - interval '90 days'),
      'over_90_days',  (select count(*) from public.reports where not is_hidden and status not in ('resolved','rejected') and created_at <  now() - interval '90 days')
    ),

    -- Recurring problems: the same category reported in the same suburb at
    -- least twice. Suburb text is matched ignoring case and spacing.
    'recurring', coalesce((
      select jsonb_agg(jsonb_build_object('category', category, 'area', area, 'count', n, 'unresolved', open)
                       order by n desc, category, area)
        from (select c.name as category,
                     min(btrim(r.suburb)) as area,
                     count(*) as n,
                     count(*) filter (where r.status not in ('resolved', 'rejected')) as open
                from public.reports r join public.categories c on c.id = r.category_id
               where not r.is_hidden and nullif(btrim(r.suburb), '') is not null
               group by c.name, lower(btrim(r.suburb))
              having count(*) >= 2
               order by n desc, c.name limit 10) z
    ), '[]'::jsonb),

    -- Median days from report to resolution, over reports that were resolved.
    'median_days_to_resolve', (
      select round((percentile_cont(0.5) within group (
                      order by extract(epoch from (resolved_at - created_at)) / 86400))::numeric, 1)
        from public.reports
       where not is_hidden and status = 'resolved' and resolved_at is not null
    ),
    'resolved_count', (select count(*) from public.reports
                        where not is_hidden and status = 'resolved' and resolved_at is not null)
  );
end $$;

revoke all on function public.staff_analytics() from public, anon;
grant execute on function public.staff_analytics() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Indexes on foreign keys (deleting a user checks these columns).
-- ---------------------------------------------------------------------------
create index audit_log_actor_idx on public.audit_log (actor_id);
create index report_flags_flagged_by_idx on public.report_flags (flagged_by);
create index report_flags_resolved_by_idx on public.report_flags (resolved_by);
create index report_updates_actor_idx on public.report_updates (actor_id);
create index user_roles_granted_by_idx on public.user_roles (granted_by);

-- ---------------------------------------------------------------------------
-- 3. categories: one read policy per role instead of two overlapping ones.
-- ---------------------------------------------------------------------------
drop policy "Anyone can read active categories" on public.categories;
drop policy "Staff can read every category" on public.categories;

create policy "Visitors can read active categories"
  on public.categories for select to anon
  using (is_active);

create policy "Signed-in users can read active categories, staff all"
  on public.categories for select to authenticated
  using (is_active or (select private.is_staff()));

-- ---------------------------------------------------------------------------
-- 4. At most 10 flags per person per day.
-- ---------------------------------------------------------------------------
create function private.limit_flags() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (
    select count(*) from public.report_flags
    where flagged_by = new.flagged_by and created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'Daily flag limit reached. Please try again tomorrow.';
  end if;
  return new;
end $$;

create trigger report_flags_limit before insert on public.report_flags
  for each row execute function private.limit_flags();
