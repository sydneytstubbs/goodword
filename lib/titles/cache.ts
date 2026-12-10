import "server-only";
import { cache } from "react";
import type { Title, TitleType } from "@/components/domain/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchTitleDetails } from "@/lib/tmdb/client";
import { castFromRow, recordToTitle, type CastMember, type TitleExtras, type TitleRecord } from "@/lib/tmdb/normalize";
import { queueTitleFacts } from "@/lib/title-facts/queue";

// The title cache (PRD 8, 9.1). A title is saved the first time anyone views
// it, and refreshed from TMDB when it's older than 7 days. If TMDB is down,
// the cached copy is used however old it is, so the app keeps working. A row
// saved before step 29 has no cast yet, so it counts as stale once (F16.12).

export const TITLE_TTL_MS = 7 * 24 * 60 * 60_000;

const COLUMNS =
  'id, tmdb_id, media_type, title, original_title, year, poster_path, genres, runtime_minutes, seasons, overview, accent, "cast", wikidata_id, fetched_at';
/** For a database that hasn't run step 29's migration yet: the same, without its columns. */
const COLUMNS_BEFORE_28 =
  "id, tmdb_id, media_type, title, original_title, year, poster_path, genres, runtime_minutes, seasons, overview, accent, fetched_at";

export type CachedTitle = Title & {
  overview?: string;
  originalTitle?: string;
  /** The `titles` row id, once saved. */
  rowId?: string;
  /** Top billed cast (F16.12). Undefined until step 29's migration has run or the title has refreshed. */
  cast?: CastMember[];
};

type Row = TitleRecord & { id?: string; cast?: unknown; wikidata_id?: string | null; fetched_at: string };

function toCachedTitle(row: Row): CachedTitle {
  const cast = castFromRow(row.cast);
  return {
    ...recordToTitle(row),
    ...(row.id ? { rowId: row.id } : {}),
    ...(cast ? { cast } : {}),
    ...(row.overview ? { overview: row.overview } : {}),
    ...(row.original_title && row.original_title !== row.title ? { originalTitle: row.original_title } : {}),
  };
}

export function isFresh(fetchedAt: string, now = Date.now()): boolean {
  return now - new Date(fetchedAt).getTime() < TITLE_TTL_MS;
}

/**
 * A movie or show, from the cache or TMDB. Null when TMDB has no such title.
 * Throws only when TMDB fails and nothing is cached.
 */
export const getTitle = cache(async (type: TitleType, tmdbId: number): Promise<CachedTitle | null> => {
  // Titles are writable only by the server (PRD 8), so this uses the service role.
  const admin = createAdminClient();
  const read = (columns: string) =>
    admin.from("titles").select(columns).eq("media_type", type).eq("tmdb_id", tmdbId).maybeSingle<Row>();
  let { data: cached, error: readError } = await read(COLUMNS);
  // 42703: undefined column, before step 29's migration has run.
  const migrated = readError?.code !== "42703";
  if (!migrated) ({ data: cached, error: readError } = await read(COLUMNS_BEFORE_28));
  if (readError) console.error("titles: cache read failed", readError.code);
  if (cached && isFresh(cached.fetched_at) && (!migrated || cached.cast != null)) return toCachedTitle(cached);

  let record: (TitleRecord & TitleExtras) | null;
  try {
    record = await fetchTitleDetails(type, tmdbId);
  } catch (error) {
    if (cached) return toCachedTitle(cached);
    throw error;
  }
  if (!record) return null;

  // On conflict the database keeps the accent from the first save (DS 4.2.1).
  const { cast, imdb_id, wikidata_id, ...core } = record;
  const row = migrated ? { ...core, cast, imdb_id, wikidata_id } : core;
  const { data: saved, error } = await admin
    .from("titles")
    .upsert({ ...row, fetched_at: new Date().toISOString() }, { onConflict: "tmdb_id,media_type" })
    .select(migrated ? COLUMNS : COLUMNS_BEFORE_28)
    .single<Row>();
  if (error || !saved) {
    console.error("titles: cache write failed", error?.code);
    return toCachedTitle({ ...row, accent: cached?.accent ?? record.accent, fetched_at: new Date().toISOString() });
  }
  // Why it matters and Behind the scenes, after the response (F16.12).
  if (migrated && saved.id) queueTitleFacts(saved.id);
  return toCachedTitle(saved);
});
