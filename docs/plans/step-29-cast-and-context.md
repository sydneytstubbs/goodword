# Step 29 plan: Cast and context on the title page

Status: **built 2026-12-10** on `claude/title-page-cast-and-facts`, not merged. Sydney approved the plan and asked for it to be built end to end; calls made along the way are in the PRD changelog (v1.12.0). It was planned as step 28, renumbered 29 when another step 28 shipped first. Spec: PRD F16.12, 9.1, 9.7, 9.8, section 8, slice 29 (v1.12.0).

## What you'll see

On a title page, under **More about the title**, next to Where to watch and Details:

- **Cast:** the top 10 billed actors, each with a headshot, name, and character. Initials show when there's no photo.
- **Why it matters:** up to 3 short facts on what was happening when it came out, what it's saying (social commentary, themes), and its legacy.
- **Behind the scenes:** up to 3 short facts on how it was made (casting, writing, filming, music, release).
- Under the facts: "From Wikipedia" (links to the article) and the CC BY-SA license link.

The facts sections hide when there's nothing good to say. They never say "you should watch this".

## How it works

1. **Someone adds a title** (or saves it, or opens its page) and it's cached for the first time. The TMDB details call we already make also asks for credits and external ids (`append_to_response`), so we get the cast, IMDb id, and Wikidata id with no extra call.
2. **After the response is sent** (Next's `after()`, as `lib/titles/providers.ts` does today), the server:
   1. asks Wikidata for the English Wikipedia article of that Wikidata id,
   2. fetches the article's plain text by section (MediaWiki API, with a descriptive User-Agent),
   3. drops the Plot and Synopsis sections, and keeps the background, themes, historical context, production, casting, filming, music, release, reception, and legacy sections,
   4. sends those sections to Claude with fixed rules (F16.12) and gets back JSON: up to 3 `matters` and 3 `behind` facts, each with the article sentence it rests on,
   5. **checks every fact:** its sentence must appear in the article word for word, or the fact is dropped,
   6. saves the result on `title_facts`: `ready`, `none`, or `failed` with the reason.
3. **Once per title, for everyone.** The second person to add it costs nothing.

## Files

- `supabase/migrations/20261211120000_cast_and_title_facts.sql`: `titles.cast`, `imdb_id`, and `wikidata_id`; the `title_facts` table; RLS (read when signed in, write by the server only).
- `lib/tmdb/client.ts`, `lib/tmdb/normalize.ts`: `append_to_response=credits,external_ids` (`aggregate_credits` for shows); normalize the top 10 cast.
- `lib/titles/cache.ts`: store cast and ids; queue facts on first cache.
- `lib/wikipedia/` (new): Wikidata lookup, article sections, section filter.
- `lib/title-facts/` (new): Claude prompt and call (reusing `lib/import/ai.ts`'s client setup and cost logging), sentence check, save, daily retry, admin rerun.
- Backfill: a section on `/admin/metrics` with a button that fills in the next 10 titles (`lib/title-facts/backfill.ts`), instead of a script, so it runs with the app's own keys.
- `app/(app)/(shell)/title/[type]/[tmdbId]/`: `cast.tsx` and `title-facts.tsx` sections; `title-detail.tsx` places them.
- `components/domain/`: a headshot (small 2:3 image with an initials fallback), added to `/styleguide`.
- `messages/en.json`: section names, credit lines, alt text.
- Settings > About: "Title facts from Wikipedia and Wikidata".
- Tests: normalize cast; section filter (no plot); the sentence check; facts once per title; RLS on `title_facts`; styleguide snapshots and axe.

## Cost and limits (estimates)

- **TMDB:** no extra calls. Headshots load from TMDB's image CDN like posters. It's free for non-commercial use with the attribution we already show. If Good Word ever earns money, TMDB needs a commercial license (true for posters today too).
- **Wikipedia and Wikidata:** free, with no fixed rate limit if we're polite (User-Agent, one request at a time, back off on 429).
- **Claude:** one call per title, roughly a few thousand tokens in and a few hundred out on the same model as imports (Haiku 5.5). At its prices that is about a tenth of a cent per title, once ever. It is an estimate; the build records real tokens.

## Questions for Sydney

1. **Framing (open question 21): decided 2026-12-10, context, not a pitch.** Why it matters retells Wikipedia and never argues "why you should watch". Principle 1 stays.
2. **Section names: decided.** "Why it matters" and "Behind the scenes".
3. **Placement:** collapsed under More about the title, like Where to watch, so friends' words stay first. Sydney didn't weigh in, so this is the default; it's easy to move.
4. **Backfill (open question 22): decided, yes.** Run once for titles already on lists.

## Not in this step

Crew, person pages, trailers, awards lists from Wikidata, non-English articles, and per-person facts.
