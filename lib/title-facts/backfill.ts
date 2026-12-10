import "server-only";
import type { TitleType } from "@/components/domain/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTitle } from "@/lib/titles/cache";
import { generateTitleFacts } from "./queue";

// The one-time backfill for titles already on a list (PRD F16.12, open
// question 22): fetch the cast for titles saved before step 29, then run
// facts for any title without them. A few titles a click, one at a time,
// so it stays inside a request's time and Wikimedia's etiquette. Safe to
// run again: titles already done are skipped.

export const BACKFILL_BATCH = 5;
/** A run still pending after this long died partway (a timeout), so the backfill tries it again. */
const STUCK_MS = 15 * 60_000;

type TitleRow = { id: string; tmdb_id: number; media_type: TitleType; cast: unknown; title_facts: FactsRow | FactsRow[] | null };
type FactsRow = { status: string; attempted_at: string };

export type BackfillStatus = { onLists: number; withFacts: number; withoutCast: number; waiting: number };

async function titlesOnLists(): Promise<TitleRow[]> {
  const admin = createAdminClient();
  const [words, saves] = await Promise.all([
    admin.from("good_words").select("title_id").returns<{ title_id: string }[]>(),
    admin.from("want_to_watch").select("title_id").returns<{ title_id: string }[]>(),
  ]);
  const ids = [...new Set([...(words.data ?? []), ...(saves.error ? [] : (saves.data ?? []))].map((r) => r.title_id))];
  const rows: TitleRow[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await admin
      .from("titles")
      .select('id, tmdb_id, media_type, "cast", title_facts(status, attempted_at)')
      .in("id", ids.slice(i, i + 200))
      .returns<TitleRow[]>();
    if (error) throw new Error(`backfill: read failed ${error.code}`);
    rows.push(...(data ?? []));
  }
  return rows;
}

const factsRow = (row: TitleRow): FactsRow | null => (Array.isArray(row.title_facts) ? (row.title_facts[0] ?? null) : row.title_facts);
const factsStatus = (row: TitleRow) => factsRow(row)?.status ?? null;
/** No facts row yet, a failed run, or a run that died partway: the backfill (an admin's click) tries these now. */
const factsDue = (row: TitleRow, now = Date.now()) => {
  const facts = factsRow(row);
  if (!facts) return true;
  if (facts.status === "failed") return true;
  return facts.status === "pending" && now - new Date(facts.attempted_at).getTime() > STUCK_MS;
};
const needsWork = (row: TitleRow) => row.cast === null || factsDue(row);

export async function backfillStatus(): Promise<BackfillStatus> {
  const rows = await titlesOnLists();
  return {
    onLists: rows.length,
    withFacts: rows.filter((r) => factsStatus(r) === "ready").length,
    withoutCast: rows.filter((r) => r.cast === null).length,
    waiting: rows.filter(needsWork).length,
  };
}

/** Works through the next batch. Returns how many titles it touched. */
export async function backfillNext(limit = BACKFILL_BATCH): Promise<number> {
  const rows = (await titlesOnLists()).filter(needsWork).slice(0, limit);
  for (const row of rows) {
    // Refreshes the title from TMDB when it has no cast yet (cache.ts), saving the cast and ids.
    if (row.cast === null) await getTitle(row.media_type, row.tmdb_id).catch(() => null);
    if (factsDue(row)) await generateTitleFacts(row.id, { force: factsStatus(row) !== null }).catch(() => false);
  }
  return rows.length;
}
