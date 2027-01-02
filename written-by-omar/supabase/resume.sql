-- Written by Omar: the resume page. Run in Supabase > SQL Editor after schema.sql.
-- Safe to run again. Nobody but the administrator can read it until it is switched on.
create table if not exists public.resume (
  id int primary key default 1 check (id = 1),
  published boolean not null default false,
  content jsonb not null default '{}'::jsonb
);
insert into public.resume (id) values (1) on conflict do nothing;

alter table public.resume enable row level security;
revoke all on public.resume from anon, authenticated;
grant select on public.resume to anon, authenticated;
grant update on public.resume to authenticated;

drop policy if exists "anyone reads the resume when it is on" on public.resume;
create policy "anyone reads the resume when it is on" on public.resume for select
  using (published or (select public.is_admin()));
drop policy if exists "admin edits the resume" on public.resume;
create policy "admin edits the resume" on public.resume for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

notify pgrst, 'reload schema';
