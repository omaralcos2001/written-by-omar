-- Run after creating your login in Supabase > Authentication > Users.
-- Replace the address with the one you used.
insert into public.admins (user_id)
select id from auth.users where email = 'you@example.com'
on conflict do nothing
returning 'Administrator added' as result;
