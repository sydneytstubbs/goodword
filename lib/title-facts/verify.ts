// Every fact Claude returns is checked here before it's stored (PRD F16.12).
// Pure, so it's unit tested. A fact passes only if the sentence it rests on is
// in the article word for word, inside a section that kind of fact may come
// from (so never the plot), and it reads in Good Word's voice.
import { normalizeText, type FactKind, type Section } from "@/lib/wikipedia/sections";

export type Fact = { text: string; source_sentence: string; section: string };
export type TitleFacts = Record<FactKind, Fact[]>;

export const MAX_FACTS_PER_KIND = 3;
export const NO_FACTS: TitleFacts = { matters: [], behind: [] };

const MIN_SOURCE = 20;
const MIN_TEXT = 12;
const MAX_TEXT = 280;

/** A pitch, not context (principle 1, 4.3): these never show. */
const PITCH = [
  /\byou (should|must|need to|have to|ought to)\b/i,
  /\bmust[- ](see|watch)\b/i,
  /\bworth (watching|a watch|your time)\b/i,
  /\bdon'?t miss\b/i,
  /\bwatch (it|this)\b/i,
  /\brecommend(ed)?\b/i,
];

function tidy(text: unknown): string {
  return typeof text === "string" ? text.replace(/\s+/g, " ").trim() : "";
}

function voiceOk(text: string): boolean {
  return text.length >= MIN_TEXT && text.length <= MAX_TEXT && !text.includes("!") && !PITCH.some((re) => re.test(text));
}

/** The section a fact's sentence comes from, preferring the one the model named. */
function sourceSection(kind: FactKind, fact: Fact, sections: Section[]): Section | null {
  const sentence = normalizeText(fact.source_sentence);
  if (sentence.length < MIN_SOURCE) return null;
  const allowed = sections.filter((s) => s.kinds.includes(kind));
  const named = allowed.find((s) => s.heading === fact.section);
  if (named && named.text.includes(sentence)) return named;
  return allowed.find((s) => s.text.includes(sentence)) ?? null;
}

/** The facts worth keeping from a model reply, at most 3 of each kind. */
export function verifyFacts(reply: Partial<Record<FactKind, unknown>>, sections: Section[]): TitleFacts {
  const result: TitleFacts = { matters: [], behind: [] };
  const usedSentences = new Set<string>();
  for (const kind of ["matters", "behind"] as const) {
    const list = Array.isArray(reply[kind]) ? (reply[kind] as Record<string, unknown>[]) : [];
    for (const raw of list) {
      if (result[kind].length === MAX_FACTS_PER_KIND) break;
      const fact: Fact = { text: tidy(raw?.text), source_sentence: tidy(raw?.source_sentence), section: tidy(raw?.section) };
      if (!voiceOk(fact.text)) continue;
      const section = sourceSection(kind, fact, sections);
      if (!section) continue;
      const key = normalizeText(fact.source_sentence);
      if (usedSentences.has(key)) continue;
      usedSentences.add(key);
      result[kind].push({ ...fact, section: section.heading });
    }
  }
  return result;
}

/** Stored facts read back from `title_facts.facts`, cleaned the same way minus the article check. */
export function factsFromRow(value: unknown): TitleFacts {
  if (!value || typeof value !== "object") return NO_FACTS;
  const row = value as Record<string, unknown>;
  const read = (kind: FactKind): Fact[] =>
    (Array.isArray(row[kind]) ? (row[kind] as Record<string, unknown>[]) : [])
      .map((raw) => ({ text: tidy(raw?.text), source_sentence: tidy(raw?.source_sentence), section: tidy(raw?.section) }))
      .filter((f) => voiceOk(f.text))
      .slice(0, MAX_FACTS_PER_KIND);
  return { matters: read("matters"), behind: read("behind") };
}

/** What the title page gets: the facts to show and the article they came from. */
export type ShownFacts = TitleFacts & { wikipediaUrl: string };
