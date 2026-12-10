import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { articleUrl } from "@/lib/wikipedia/sections";
import { queueTitleFacts } from "./queue";
import { factsFromRow, type ShownFacts } from "./verify";

// What the title page shows from `title_facts` (PRD F16.12). Facts are shared
// by everyone and readable by anyone signed in (section 8); the server reads
// them with the service role like the rest of the title cache. A title with
// no row yet, or a failed run more than a day old, is queued here, which also
// covers titles saved before step 28.

const DAY_MS = 24 * 60 * 60_000;


type Row = { status: "pending" | "ready" | "none" | "failed"; facts: unknown; wikipedia_title: string | null; attempted_at: string };

export const getTitleFacts = cache(async (rowId: string | undefined): Promise<ShownFacts | null> => {
  if (!rowId) return null;
  const { data, error } = await createAdminClient()
    .from("title_facts")
    .select("status, facts, wikipedia_title, attempted_at")
    .eq("title_id", rowId)
    .maybeSingle<Row>();
  if (error) {
    // 42P01: no such table, before step 28's migration. Show nothing.
    if (error.code !== "42P01" && error.code !== "PGRST205") console.error("title facts: read failed", error.code);
    return null;
  }
  const stale = data && (data.status === "failed" || data.status === "pending") && Date.now() - new Date(data.attempted_at).getTime() > DAY_MS;
  if (!data || stale) queueTitleFacts(rowId);
  if (!data || data.status !== "ready" || !data.wikipedia_title) return null;
  const facts = factsFromRow(data.facts);
  if (facts.matters.length + facts.behind.length === 0) return null;
  return { ...facts, wikipediaUrl: articleUrl(data.wikipedia_title) };
});
