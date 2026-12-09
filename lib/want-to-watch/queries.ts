import "server-only";
import type { List } from "@/components/domain/types";
import { createClient } from "@/lib/supabase/server";
import { recordToTitle, type TitleRecord } from "@/lib/tmdb/normalize";
import { withServices } from "@/lib/good-words/queries";
import { isMissing } from "@/lib/supabase/missing";

// Want to watch (PRD F17): the viewer's own, private list of titles to get
// to. Read under row-level security, so it's only ever yours. Null when the
// database doesn't have it yet (its migration hasn't run): the app then hides
// the feature rather than failing.

type Row = { created_at: string; titles: Omit<TitleRecord, "overview" | "original_title"> & { id: string } };

const TITLE = "titles(id, tmdb_id, media_type, title, year, poster_path, genres, runtime_minutes, seasons, accent)";

/** The title keys ("tv-1396") on your Want to watch, for the toggles. */
export async function wantToWatchKeys(): Promise<string[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("want_to_watch").select("titles(media_type, tmdb_id)").returns<Array<{ titles: { media_type: string; tmdb_id: number } }>>();
  if (error) {
    if (isMissing(error)) return null;
    throw new Error(`want to watch keys: ${error.code}`);
  }
  return data.map((r) => `${r.titles.media_type}-${r.titles.tmdb_id}`);
}

/** Your Want to watch as list cards, newest first, with streaming services for the filters. */
export async function wantToWatchList(region: string): Promise<List | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("want_to_watch")
    .select(`created_at, ${TITLE}`)
    .order("created_at", { ascending: false })
    .returns<Row[]>();
  if (error) {
    if (isMissing(error)) return null;
    throw new Error(`want to watch: ${error.code}`);
  }
  const cards = data.map((row) => ({ title: recordToTitle(row.titles), goodWords: [] }));
  const rowIds = new Map(data.map((row) => [recordToTitle(row.titles).id, row.titles.id]));
  return withServices(cards, rowIds, region);
}
