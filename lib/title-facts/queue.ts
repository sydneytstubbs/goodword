import "server-only";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { englishArticleFor, fetchArticle } from "@/lib/wikipedia/client";
import { FACTS_MODEL, pickFacts } from "./ai";
import { runTitleFacts, type FactsDeps } from "./run";

// Title facts run after the response (PRD F16.12), so nothing waits on them,
// and once per title for everyone: `claim_title_facts` lets exactly one
// request do the work, and retries a failure at most once a day. Runs in one
// server instance go one at a time, to be gentle with Wikipedia.

const deps: FactsDeps = { articleFor: englishArticleFor, fetchArticle, pick: pickFacts, model: FACTS_MODEL };

let chain: Promise<unknown> = Promise.resolve();

type TitleRow = { id: string; title: string; year: number | null; media_type: "movie" | "tv"; wikidata_id: string | null };

/** Claims, runs, and saves one title's facts. True if this call did the work. Used by the queue and the backfill. */
export async function generateTitleFacts(rowId: string, options: { force?: boolean } = {}): Promise<boolean> {
  const admin = createAdminClient();
  if (options.force) {
    await admin.from("title_facts").upsert({ title_id: rowId, status: "pending", reason: null, attempted_at: new Date().toISOString() }, { onConflict: "title_id" });
  } else {
    const { data: claimed, error } = await admin.rpc("claim_title_facts", { p_title: rowId });
    if (error) {
      // 42883 / PGRST202: the function doesn't exist yet, before step 29's migration.
      if (error.code !== "42883" && error.code !== "PGRST202") console.error("title facts: claim failed", error.code);
      return false;
    }
    if (!claimed) return false;
  }
  const { data: title } = await admin
    .from("titles")
    .select("id, title, year, media_type, wikidata_id")
    .eq("id", rowId)
    .maybeSingle<TitleRow>();
  if (!title) return false;
  const outcome = await runTitleFacts({ title: title.title, year: title.year, type: title.media_type, wikidataId: title.wikidata_id }, deps);
  const now = new Date().toISOString();
  const { error } = await admin
    .from("title_facts")
    .update({ ...outcome, attempted_at: now, generated_at: outcome.status === "failed" ? null : now })
    .eq("title_id", rowId);
  if (error) console.error("title facts: save failed", error.code);
  if (outcome.status === "failed") console.error("title facts: run failed", outcome.reason);
  return true;
}

/** Queue one title's facts for after the response. Cheap to call often: the claim decides. */
export function queueTitleFacts(rowId: string) {
  after(() => {
    chain = chain.then(() => generateTitleFacts(rowId)).catch((error) => console.error("title facts: run threw", (error as Error).name));
    return chain;
  });
}
