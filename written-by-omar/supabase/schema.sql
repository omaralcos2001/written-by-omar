-- Written by Omar: database, access rules and image storage.
-- Run once in Supabase > SQL Editor. Safe to run again.

-- ---------- Who is an administrator ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
-- No policies on purpose: nobody can read or change this table through the API.
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Tables ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  tagline text not null default 'Stories, one chapter at a time.',
  about_html text not null default '',
  photo_path text,
  email text not null default '',
  links jsonb not null default '[]'::jsonb
);
insert into public.settings (id) values (1) on conflict do nothing;

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(trim(title)) > 0),
  subtitle text not null default '',
  description text not null default '',
  genre text not null default '',
  status text not null default 'ongoing' check (status in ('ongoing', 'complete')),
  color text not null default 'brick',
  cover_path text,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete cascade,
  number int not null check (number > 0),
  title text not null default '',
  content_html text not null default '',
  word_count int not null default 0,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chapters_book_number unique (book_id, number) deferrable initially immediate
);

-- Keep updated_at current, and stamp the first time something is published.
create or replace function public.touch_row()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.published and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;

drop trigger if exists books_touch on public.books;
create trigger books_touch before insert or update on public.books
  for each row execute function public.touch_row();
drop trigger if exists chapters_touch on public.chapters;
create trigger chapters_touch before insert or update on public.chapters
  for each row execute function public.touch_row();

-- Swap a chapter with its neighbour. Runs with the caller's rights, so the
-- rules below still apply: only an administrator can move anything.
create or replace function public.move_chapter(chapter uuid, direction int)
returns void language plpgsql set search_path = '' as $$
declare
  me public.chapters;
  other public.chapters;
begin
  select * into me from public.chapters where id = chapter;
  if direction < 0 then
    select * into other from public.chapters
      where book_id = me.book_id and number < me.number order by number desc limit 1;
  else
    select * into other from public.chapters
      where book_id = me.book_id and number > me.number order by number limit 1;
  end if;
  if other.id is null then return; end if;
  set constraints public.chapters_book_number deferred;
  update public.chapters set number = other.number where id = me.id;
  update public.chapters set number = me.number where id = other.id;
end $$;
revoke all on function public.move_chapter(uuid, int) from public, anon;
grant execute on function public.move_chapter(uuid, int) to authenticated;

-- ---------- Access rules ----------
alter table public.settings enable row level security;
alter table public.books enable row level security;
alter table public.chapters enable row level security;

revoke all on public.settings, public.books, public.chapters from anon, authenticated;
grant select on public.settings, public.books, public.chapters to anon, authenticated;
grant insert, update, delete on public.books, public.chapters to authenticated;
grant update on public.settings to authenticated;

drop policy if exists "anyone reads settings" on public.settings;
create policy "anyone reads settings" on public.settings for select using (true);
drop policy if exists "admin edits settings" on public.settings;
create policy "admin edits settings" on public.settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "anyone reads published books" on public.books;
create policy "anyone reads published books" on public.books for select using (published);
drop policy if exists "admin manages books" on public.books;
create policy "admin manages books" on public.books for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "anyone reads published chapters" on public.chapters;
create policy "anyone reads published chapters" on public.chapters for select
  using (published and exists (
    select 1 from public.books b where b.id = book_id and b.published
  ));
drop policy if exists "admin manages chapters" on public.chapters;
create policy "admin manages chapters" on public.chapters for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- Image storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin lists images" on storage.objects;
create policy "admin lists images" on storage.objects for select to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));
drop policy if exists "admin uploads images" on storage.objects;
create policy "admin uploads images" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (select public.is_admin()));
drop policy if exists "admin deletes images" on storage.objects;
create policy "admin deletes images" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));
