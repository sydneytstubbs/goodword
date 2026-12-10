-- Step 29 (PRD v1.12.0, F16.12): cast and context on the title page.
-- `titles` gains the cast and two outside ids from the same TMDB details call,
-- and `title_facts` holds Why it matters and Behind the scenes, one row per
-- title, shared by everyone. Both are read by anyone signed in and written
-- only by the server (service role): no insert, update, or delete policies.
-- Every step can run twice safely. Until this runs, the app shows neither
-- section, so deploying first is fine.

-- Up to 10 billed actors: [{ "id": 1, "name": "…", "character": "…", "profile_path": "/…" }].
-- Null means not fetched yet (the title refreshes on its next view); [] means none.
alter table public.titles add column if not exists "cast" jsonb
  check ("cast" is null or jsonb_typeof("cast") = 'array');
alter table public.titles add column if not exists imdb_id text
  check (imdb_id is null or imdb_id ~ '^tt[0-9]{1,10}$');
alter table public.titles add column if not exists wikidata_id text
  check (wikidata_id is null or wikidata_id ~ '^Q[0-9]{1,12}$');

create table if not exists public.title_facts (
  id uuid primary key default gen_random_uuid(),
  title_id uuid not null unique references public.titles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'ready', 'none', 'failed')),
  -- Why the row is `none` or `failed` (no_wikidata, no_article, no_facts, wikipedia, model, …). Never user data.
  reason text check (reason is null or length(reason) <= 64),
  wikipedia_title text,
  wikipedia_revision bigint,
  -- { "matters": [{ "text", "source_sentence", "section" }], "behind": [ … ] }, at most 3 each.
  facts jsonb not null default '{"matters": [], "behind": []}'::jsonb check (jsonb_typeof(facts) = 'object'),
  model text,
  input_tokens integer,
  output_tokens integer,
  attempted_at timestamptz not null default now(),
  generated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.title_facts enable row level security;

drop policy if exists "title_facts: read when signed in" on public.title_facts;
create policy "title_facts: read when signed in" on public.title_facts
  for select to authenticated using (true);

drop trigger if exists title_facts_touch on public.title_facts;
create trigger title_facts_touch before update on public.title_facts
  for each row execute function public.touch_updated_at();

-- Claim a title for a facts run, so two requests never both call Claude for it.
-- Returns true when this caller should do the work: no row yet, or a failed row
-- (or a stuck pending one) last tried more than a day ago. Server only.
create or replace function public.claim_title_facts(p_title uuid)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  claimed uuid;
begin
  insert into public.title_facts (title_id, status, attempted_at)
  values (p_title, 'pending', now())
  on conflict (title_id) do update
    set status = 'pending', reason = null, attempted_at = now()
    where public.title_facts.status in ('failed', 'pending')
      and public.title_facts.attempted_at < now() - interval '1 day'
  returning id into claimed;
  return claimed is not null;
end;
$$;

revoke all on function public.claim_title_facts(uuid) from public, anon, authenticated;
grant execute on function public.claim_title_facts(uuid) to service_role;
