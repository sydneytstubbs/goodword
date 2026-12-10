-- Step 27 (PRD v1.10.0): cover photos (F1), the wide picture across the top
-- of My Recs and your person view. They work like profile photos (step 25):
-- a public bucket with a folder per person, writes only in your own folder,
-- and the path on your profile. Every step can run twice safely. The app
-- hides cover photos until this has run, so deploying first is fine.

alter table public.profiles add column if not exists cover_path text
  check (cover_path is null or cover_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,64}\.jpg$');

-- Public reads, so a cover is a plain cacheable image. Names are random, and a
-- cover only shows on a page the viewer can already open. 1500 x 500 JPEGs
-- are well under 4 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', true, 4194304, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "covers: write own folder" on storage.objects;
create policy "covers: write own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'covers' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "covers: remove own folder" on storage.objects;
create policy "covers: remove own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- One person's cover path, for their person view. Like avatar_paths, only
-- the path, and never for a deleted account.
create or replace function public.cover_path(p_user uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select p.cover_path
  from public.profiles p
  where p.user_id = p_user
    and p.deleted_at is null;
$$;

revoke all on function public.cover_path(uuid) from public, anon;
grant execute on function public.cover_path(uuid) to authenticated;
