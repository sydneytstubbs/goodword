import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { IMPORT_MODEL } from "@/lib/import/ai";
import type { Section } from "@/lib/wikipedia/sections";

// Picking Why it matters and Behind the scenes from a title's Wikipedia
// article (PRD F16.12, 9.7). One call per title, ever, on the same small model
// as imports, with structured output. It retells the article; it never
// recommends anything (principle 1, 4.3), and every fact is checked against
// the article afterwards (verify.ts), so a made-up fact never shows.

export const FACTS_MODEL = IMPORT_MODEL;

export type FactsInput = { title: string; year: number | null; type: "movie" | "tv"; sections: Section[] };
export type FactsReply = {
  reply: { matters: unknown[]; behind: unknown[] };
  inputTokens: number;
  outputTokens: number;
};
export type PickFacts = (input: FactsInput) => Promise<FactsReply>;

export class FactsError extends Error {
  constructor(readonly reason: "config" | "auth" | "forbidden" | "rate_limited" | "bad_request" | "unavailable" | "refused" | "unparsed" | "failed") {
    super(`Couldn't pick facts: ${reason}`);
    this.name = "FactsError";
  }
}

const Fact = z.object({
  text: z.string(),
  source_sentence: z.string(),
  section: z.string(),
});
const Reply = z.object({ matters: z.array(Fact), behind: z.array(Fact) });

// Fixed, so it's cached across titles and never varies by request.
const SYSTEM = `You pick a few true, interesting facts about a movie or TV show from its Wikipedia article, for people deciding whether to watch something a friend vouched for. Their friends make the case; you only give context.

You get the article's sections, each labeled with which kinds of fact it may supply.

Return two lists:
- matters ("Why it matters"): up to 3 facts about its historical context (what was happening when it came out and how the work speaks to that), its social commentary or themes, and its legacy or influence. Only from sections labeled "matters".
- behind ("Behind the scenes"): up to 3 facts about how it was made: development, writing, casting, filming, music, effects, and release. Only from sections labeled "behind".

For each fact:
- text: one or two short sentences, under 240 characters, in plain, warm, specific English. Say only what the article says. Never add numbers, names, dates, or claims the article doesn't state.
- source_sentence: one sentence copied from the article exactly, character for character, that the fact rests on.
- section: the section's label exactly as given.

Rules:
- No spoilers: nothing about what happens in the story past its opening setup, no endings, deaths, twists, or reveals.
- Never tell the reader to watch it, and never call it a must-see, essential, or worth watching. Don't give scores, star ratings, or rankings. You may say what critics or historians said when you attribute it ("Critics at the time called it...").
- Nothing about anyone's private life beyond what the work itself is about.
- No exclamation marks. No superlatives the article doesn't make.
- Prefer the surprising and the specific over the generic. Skip box-office figures unless they say something about the time.
- Fewer facts are better than weak ones. Return an empty list when nothing good fits.`;

function userMessage({ title, year, type, sections }: FactsInput): string {
  const head = `${type === "movie" ? "Film" : "Series"}: ${title}${year ? ` (${year})` : ""}`;
  const body = sections.map((s) => `### ${s.heading}\nMay supply: ${s.kinds.join(", ")}\n\n${s.text}`).join("\n\n");
  return `${head}\n\nArticle sections:\n\n${body}`;
}

export const pickFacts: PickFacts = async (input) => {
  if (!process.env.ANTHROPIC_API_KEY) throw new FactsError("config");
  const client = new Anthropic({ maxRetries: 2, timeout: 60_000 });
  let response;
  try {
    response = await client.messages.parse({
      model: FACTS_MODEL,
      // Six short facts, and room for the model's thinking.
      max_tokens: 8000,
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: userMessage(input) }],
      // Choosing what's interesting and checking it's in the article takes some care: medium effort.
      output_config: { format: zodOutputFormat(Reply), effort: "medium" },
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      // 401 is a bad or revoked key; 403 is a key that can't use this model or workspace. Logged without the key.
      console.error("title facts: the API refused the key", error.status, error.message.slice(0, 200));
      throw new FactsError(error.status === 403 ? "forbidden" : "auth");
    }
    if (error instanceof Anthropic.RateLimitError) throw new FactsError("rate_limited");
    if (error instanceof Anthropic.BadRequestError || error instanceof Anthropic.NotFoundError) {
      console.error("title facts: the API rejected the request", error.status, error.message.slice(0, 200));
      throw new FactsError("bad_request");
    }
    if (error instanceof Anthropic.APIError) throw new FactsError("unavailable");
    throw new FactsError("failed");
  }
  if (response.stop_reason === "refusal") throw new FactsError("refused");
  const parsed = response.parsed_output;
  if (!parsed) throw new FactsError("unparsed");
  return {
    reply: parsed,
    inputTokens:
      response.usage.input_tokens + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0),
    outputTokens: response.usage.output_tokens,
  };
};
