-- Written by Omar: public comments on chapters.
-- Run in Supabase > SQL Editor after schema.sql. Safe to run again.
--
-- Readers have no account. The first time someone comments, their browser makes
-- a secret token and the database gives them a flower name nobody else has.
-- Only a fingerprint (hash) of the token is kept.

alter table public.settings add column if not exists comments_open boolean not null default true;

create table if not exists public.readers (
  id uuid primary key default gen_random_uuid(),
  token_hash bytea not null unique,
  name text not null unique,
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  reader_id uuid not null references public.readers (id) on delete cascade,
  name text not null,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists comments_by_chapter on public.comments (chapter_id, created_at desc);
create index if not exists comments_by_reader on public.comments (reader_id);

-- Used only to slow down spam. Addresses are stored scrambled and kept for a day.
create table if not exists public.comment_log (
  address_hash bytea,
  at timestamptz not null default now()
);
create table if not exists public.comment_salt (
  id int primary key default 1 check (id = 1),
  salt text not null default gen_random_uuid()::text
);
insert into public.comment_salt (id) values (1) on conflict do nothing;

-- ---------- Access rules ----------
alter table public.readers enable row level security;
alter table public.comments enable row level security;
alter table public.comment_log enable row level security;
alter table public.comment_salt enable row level security;
revoke all on public.readers, public.comments, public.comment_log, public.comment_salt
  from anon, authenticated;

-- Everyone may read these columns. reader_id is left out on purpose.
grant select (id, chapter_id, name, body, created_at) on public.comments to anon, authenticated;
grant delete on public.comments to authenticated;

-- The inner query follows the rules on chapters, so comments on a draft stay hidden.
drop policy if exists "anyone reads comments on published chapters" on public.comments;
create policy "anyone reads comments on published chapters" on public.comments for select
  using (exists (select 1 from public.chapters c where c.id = chapter_id));
drop policy if exists "admin deletes comments" on public.comments;
create policy "admin deletes comments" on public.comments for delete to authenticated
  using ((select public.is_admin()));

-- ---------- Flower names ----------
create or replace function public.pick_flower()
returns text language plpgsql volatile set search_path = '' as $$
declare
  flowers constant text[] := array[
    'Acacia','Allium','Alstroemeria','Alyssum','Amaryllis','Anemone','Angelica','Aster','Azalea',
    'Balloon Flower','Begonia','Bellflower','Bergamot','Bluebell','Borage','Bougainvillea','Buttercup',
    'Calendula','Calla Lily','Camellia','Campion','Candytuft','Carnation','Catmint','Celosia',
    'Chamomile','Cherry Blossom','Chrysanthemum','Clematis','Clover','Columbine','Coneflower',
    'Coreopsis','Cornflower','Cosmos','Cowslip','Crocus','Cyclamen','Daffodil','Dahlia','Daisy',
    'Daphne','Daylily','Delphinium','Dianthus','Edelweiss','Evening Primrose','Forget-Me-Not',
    'Forsythia','Foxglove','Frangipani','Freesia','Fuchsia','Gardenia','Gazania','Gentian','Geranium',
    'Gerbera','Gladiolus','Goldenrod','Grape Hyacinth','Gypsophila','Hawthorn','Heather','Heliotrope',
    'Hellebore','Hibiscus','Hollyhock','Honeysuckle','Hyacinth','Hydrangea','Iris','Jacaranda',
    'Jasmine','Jonquil','Kalanchoe','Lantana','Larkspur','Lavender','Lilac','Lily',
    'Lily of the Valley','Lisianthus','Lobelia','Lotus','Lupine','Magnolia','Mallow','Marigold',
    'Meadowsweet','Mimosa','Moonflower','Morning Glory','Nasturtium','Nemesia','Nigella','Oleander',
    'Orchid','Pansy','Passionflower','Peony','Periwinkle','Petunia','Phlox','Plumeria','Poinsettia',
    'Poppy','Primrose','Protea','Queen of the Night','Ranunculus','Rhododendron','Rose','Sampaguita',
    'Scabiosa','Snapdragon','Snowdrop','Speedwell','Star Jasmine','Statice','Stephanotis','Sunflower',
    'Sweet Pea','Sweet William','Thistle','Trillium','Tuberose','Tulip','Valerian','Verbena','Violet',
    'Water Lily','Waratah','Wallflower','Wisteria','Yarrow','Ylang-Ylang','Zinnia'];
  kinds constant text[] := array[
    'Amber','Autumn','Blue','Coral','Crimson','Dawn','Dusky','Evening','Garden','Golden','Ivory',
    'Little','Midnight','Misty','Morning','Mountain','Pink','Rainy','River','Scarlet','Silver',
    'Spring','Summer','Velvet','White','Wild','Winter','Yellow'];
  found text;
begin
  -- A plain flower while any are free, then "Golden Marigold", then "Golden Marigold 2".
  select f into found from unnest(flowers) f
    where not exists (select 1 from public.readers r where r.name = f)
    order by random() limit 1;
  if found is not null then return found; end if;
  select k || ' ' || f into found from unnest(kinds) k cross join unnest(flowers) f
    where not exists (select 1 from public.readers r where r.name = k || ' ' || f)
    order by random() limit 1;
  if found is not null then return found; end if;
  return kinds[1 + floor(random() * array_length(kinds, 1))::int] || ' '
    || flowers[1 + floor(random() * array_length(flowers, 1))::int] || ' '
    || (select count(*) from public.readers);
end $$;
revoke all on function public.pick_flower() from public, anon, authenticated;

-- ---------- What readers can do ----------
-- The only way to add a comment. Messages starting "P0001" are shown to the reader.
create or replace function public.post_comment(chapter uuid, token text, message text)
returns table (id uuid, name text, body text, created_at timestamptz)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me public.readers;
  clean text;
  headers json;
  address text;
  hashed bytea;
begin
  if not (select s.comments_open from public.settings s where s.id = 1) then
    raise exception 'Comments are closed at the moment.';
  end if;
  if not exists (
    select 1 from public.chapters c join public.books b on b.id = c.book_id
    where c.id = chapter and c.published and b.published
  ) then
    raise exception 'This chapter isn''t available any more.';
  end if;
  if token is null or length(token) not between 32 and 100 then
    raise exception 'Reload the page, then try again.';
  end if;

  -- Drop control and invisible direction characters, and long runs of blank lines.
  clean := regexp_replace(coalesce(message, ''), '[\u0001-\u0009\u000B-\u001F\u007F\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069]', '', 'g');
  clean := regexp_replace(clean, '\n\s*\n\s*', E'\n\n', 'g');
  clean := regexp_replace(clean, '^\s+|\s+$', '', 'g');
  if clean = '' then raise exception 'Write something first.'; end if;
  if length(clean) > 2000 then raise exception 'That''s too long. Keep it under 2,000 characters.'; end if;

  -- One at a time, so limits and names can't be beaten by posting in parallel.
  perform pg_advisory_xact_lock(20261230);

  headers := nullif(current_setting('request.headers', true), '')::json;
  address := coalesce(headers ->> 'cf-connecting-ip', trim(split_part(headers ->> 'x-forwarded-for', ',', 1)));
  hashed := sha256(convert_to((select s.salt from public.comment_salt s) || address, 'UTF8'));
  delete from public.comment_log l where l.at < now() - interval '1 day';
  if (select count(*) from public.comment_log l where l.address_hash = hashed and l.at > now() - interval '10 minutes') >= 8
    or (select count(*) from public.comment_log l where l.address_hash = hashed) >= 60
    or (select count(*) from public.comment_log l where l.at > now() - interval '1 hour') >= 300 then
    raise exception 'That''s a lot of comments in a short time. Wait a few minutes, then try again.';
  end if;

  select * into me from public.readers r where r.token_hash = sha256(convert_to(token, 'UTF8'));
  if me.blocked then raise exception 'You can''t comment here.'; end if;
  if me.id is null then
    insert into public.readers (token_hash, name)
      values (sha256(convert_to(token, 'UTF8')), public.pick_flower())
      returning * into me;
  elsif exists (
    select 1 from public.comments c
    where c.reader_id = me.id and c.chapter_id = chapter and c.body = clean
      and c.created_at > now() - interval '1 day'
  ) then
    raise exception 'You''ve already posted that.';
  end if;

  insert into public.comment_log (address_hash) values (hashed);
  return query
    insert into public.comments as c (chapter_id, reader_id, name, body)
    values (chapter, me.id, me.name, clean)
    returning c.id, c.name, c.body, c.created_at;
end $$;
revoke all on function public.post_comment(uuid, text, text) from public;
grant execute on function public.post_comment(uuid, text, text) to anon, authenticated;

-- Readers can take back their own comments.
create or replace function public.delete_my_comment(comment uuid, token text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  delete from public.comments c using public.readers r
    where c.id = comment and r.id = c.reader_id
      and r.token_hash = sha256(convert_to(token, 'UTF8'));
  return found;
end $$;
revoke all on function public.delete_my_comment(uuid, text) from public;
grant execute on function public.delete_my_comment(uuid, text) to anon, authenticated;

-- ---------- What the administrator can do ----------
-- Stops one reader from commenting and removes everything they wrote.
create or replace function public.block_reader(comment uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  who uuid;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  select c.reader_id into who from public.comments c where c.id = comment;
  update public.readers r set blocked = true where r.id = who;
  delete from public.comments c where c.reader_id = who;
end $$;
revoke all on function public.block_reader(uuid) from public, anon;
grant execute on function public.block_reader(uuid) to authenticated;

-- Tell Supabase's API about the new tables and functions straight away.
notify pgrst, 'reload schema';
