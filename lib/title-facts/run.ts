// One title's facts run (PRD F16.12): Wikidata id → English Wikipedia article
// → the sections facts may come from → one Claude call → every fact checked
// against the article. Dependencies are passed in, so tests fake the network
// and the model. Always resolves to an outcome to store; never throws.
import type { Article } from "@/lib/wikipedia/client";
import { articleSections } from "@/lib/wikipedia/sections";
import type { PickFacts } from "./ai";
import { NO_FACTS, verifyFacts, type TitleFacts } from "./verify";

export type FactsTitle = { title: string; year: number | null; type: "movie" | "tv"; wikidataId: string | null };

export type FactsDeps = {
  articleFor: (wikidataId: string) => Promise<string | null>;
  fetchArticle: (title: string) => Promise<Article | null>;
  pick: PickFacts;
  model: string;
};

export type FactsOutcome = {
  status: "ready" | "none" | "failed";
  reason: string | null;
  facts: TitleFacts;
  wikipedia_title: string | null;
  wikipedia_revision: number | null;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
};

const empty = (status: "none" | "failed", reason: string, extra: Partial<FactsOutcome> = {}): FactsOutcome => ({
  status,
  reason,
  facts: NO_FACTS,
  wikipedia_title: null,
  wikipedia_revision: null,
  model: null,
  input_tokens: null,
  output_tokens: null,
  ...extra,
});

export async function runTitleFacts(title: FactsTitle, deps: FactsDeps): Promise<FactsOutcome> {
  if (!title.wikidataId) return empty("none", "no_wikidata");
  let article: Article | null;
  try {
    const name = await deps.articleFor(title.wikidataId);
    if (!name) return empty("none", "no_article");
    article = await deps.fetchArticle(name);
  } catch {
    return empty("failed", "wikipedia");
  }
  if (!article) return empty("none", "no_article");
  const where = { wikipedia_title: article.title, wikipedia_revision: article.revision };
  const sections = articleSections(article.extract);
  if (sections.length === 0) return empty("none", "no_sections", where);
  let picked;
  try {
    picked = await deps.pick({ title: title.title, year: title.year, type: title.type, sections });
  } catch (error) {
    const reason = error instanceof Error && "reason" in error ? `model_${String((error as { reason: unknown }).reason)}` : "model";
    return empty("failed", reason.slice(0, 64), where);
  }
  const facts = verifyFacts(picked.reply, sections);
  const found = facts.matters.length + facts.behind.length > 0;
  return {
    status: found ? "ready" : "none",
    reason: found ? null : "no_facts",
    facts,
    ...where,
    model: deps.model,
    input_tokens: picked.inputTokens,
    output_tokens: picked.outputTokens,
  };
}
