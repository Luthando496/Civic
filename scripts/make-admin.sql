-- Promote ONE existing account to administrator. Run once, by you, in the
-- Supabase dashboard's SQL editor (or `supabase db query`), after you have
-- registered normally. This is the only way to create the first administrator;
-- every later role change goes through the set_user_role() function.
--
-- 1. Replace the email below with your own.
-- 2. Run it. It should report "1 row".

insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where email = 'replace-me@example.com'
on conflict (user_id) do update set role = 'admin';
