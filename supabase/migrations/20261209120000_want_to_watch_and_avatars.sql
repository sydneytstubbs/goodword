-- Step 25 (PRD v1.8.0): Want to watch (F17) and profile photos (F2.4).
-- Every step can run twice safely. The app hides both features until this
-- has run, so deploying first is fine.

-- 1. Want to watch: private to its owner. Nobody else can read it, and it
-- never counts toward anything others see (the title page's count reads
-- good_words only).
create table if not exists public.want_to_watch (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title_id uuid not null references public.titles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, title_id)
);

create index if not exists want_to_watch_user_created on public.want_to_watch (user_id, created_at desc);

alter table public.want_to_watch enable row level security;

drop policy if exists "want_to_watch: read own" on public.want_to_watch;
create policy "want_to_watch: read own" on public.want_to_watch
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "want_to_watch: add own" on public.want_to_watch;
create policy "want_to_watch: add own" on public.want_to_watch
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "want_to_watch: remove own" on public.want_to_watch;
create policy "want_to_watch: remove own" on public.want_to_watch
  for delete to authenticated using (user_id = (select auth.uid()));

-- 2. Profile photos. The path is inside the avatars bucket, under the
-- owner's own folder: "<user id>/<random>.jpg". Null means initials.
alter table public.profiles add column if not exists avatar_path text
  check (avatar_path is null or avatar_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,64}\.jpg$');

-- Public reads, so an avatar is a plain cacheable image. Names are random,
-- and a photo is only ever shown beside a name the viewer can already see.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars: write own folder" on storage.objects;
create policy "avatars: write own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: remove own folder" on storage.objects;
create policy "avatars: remove own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Avatar paths for the people on screen. People appear by id wherever the
-- viewer can see them (lists, comments, friends), so this answers for any id
-- it's given, but only the path, and never for a deleted account.
create or replace function public.avatar_paths(p_users uuid[])
returns table (user_id uuid, avatar_path text)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.avatar_path
  from public.profiles p
  where p.user_id = any (p_users[1:200])
    and p.avatar_path is not null
    and p.deleted_at is null;
$$;

revoke all on function public.avatar_paths(uuid[]) from public, anon;
grant execute on function public.avatar_paths(uuid[]) to authenticated;
