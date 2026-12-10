// A Wikipedia article's plain text, split into the sections title facts may
// come from (PRD F16.12, 9.8). Pure, so it's unit tested without the network.
// Plot, synopsis, and episode sections never pass: that's the spoiler rule.

/** Why it matters, or Behind the scenes. */
export type FactKind = "matters" | "behind";

export type Section = {
  /** The heading as written, with its parents: "Production › Casting". */
  heading: string;
  text: string;
  /** Which kinds of fact may come from this section. */
  kinds: FactKind[];
};

/** Headings whose sections (and everything under them) never reach the model. */
const NEVER = [
  "plot", "synopsis", "summary", "premise", "story", "storyline", "episodes", "episode list", "series overview",
  "season", "cast", "characters", "track listing", "references", "notes", "citations", "sources", "bibliography",
  "external links", "see also", "further reading", "footnotes", "explanatory notes", "works cited",
];

const BEHIND = [
  "production", "development", "pre-production", "writing", "screenplay", "casting", "filming", "principal photography",
  "post-production", "music", "score", "soundtrack", "design", "visual effects", "effects", "cinematography",
  "release", "distribution", "marketing", "promotion", "conception", "origins", "background", "locations", "editing",
];

const MATTERS = [
  "background", "historical context", "context", "historical", "themes", "theme", "analysis", "interpretation",
  "style", "release", "reception", "critical response", "critical reception", "response", "legacy", "influence",
  "impact", "cultural impact", "controversy", "controversies", "historical accuracy", "politics", "political",
  "social", "accolades", "awards", "box office", "commentary", "symbolism", "allegory", "significance",
];

function matches(heading: string, words: string[]): boolean {
  const h = heading.toLowerCase();
  return words.some((w) => h === w || h.startsWith(`${w} `) || h.endsWith(` ${w}`) || h.includes(` ${w} `) || h.startsWith(`${w}:`));
}

/** The kinds a section heading allows, or null when the section must never be read. */
export function kindsFor(heading: string): FactKind[] | null {
  if (matches(heading, NEVER)) return null;
  const kinds: FactKind[] = [];
  if (matches(heading, MATTERS)) kinds.push("matters");
  if (matches(heading, BEHIND)) kinds.push("behind");
  return kinds;
}

const HEADING = /^(={2,6})\s*(.+?)\s*\1\s*$/;

/** Whitespace and quote marks made uniform, so a quoted sentence can be found again. */
export function normalizeText(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”‟″]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** Most text per section, and in all, sent to the model: about 10,000 tokens. */
export const MAX_SECTION_CHARS = 6_000;
export const MAX_TOTAL_CHARS = 40_000;

/**
 * Splits an extract from the MediaWiki API (`explaintext`, `exsectionformat=wiki`)
 * into usable sections. The lead (before the first heading) is left out: F16.12
 * names the sections facts come from. A subsection takes its parent's kinds,
 * unless its own heading names some, and is dropped under a parent that's never read.
 */
export function articleSections(extract: string): Section[] {
  const out: Section[] = [];
  const stack: { level: number; heading: string; kinds: FactKind[] | null }[] = [];
  let current: { heading: string; kinds: FactKind[] | null; lines: string[] } | null = null;
  const flush = () => {
    if (!current || !current.kinds || current.kinds.length === 0) return;
    const text = normalizeText(current.lines.join(" "));
    if (text.length < 40) return;
    out.push({ heading: current.heading, text: text.slice(0, MAX_SECTION_CHARS), kinds: current.kinds });
  };
  for (const line of extract.split("\n")) {
    const m = line.match(HEADING);
    if (!m) {
      current?.lines.push(line);
      continue;
    }
    flush();
    const level = m[1].length;
    const heading = m[2].trim();
    while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
    const parent = stack[stack.length - 1];
    const own = kindsFor(heading);
    let kinds: FactKind[] | null;
    if (parent && parent.kinds === null) kinds = null;
    else if (own === null) kinds = null;
    else kinds = own.length ? own : (parent?.kinds ?? []);
    stack.push({ level, heading, kinds });
    current = { heading: stack.map((s) => s.heading).join(" › "), kinds, lines: [] };
  }
  flush();
  let total = 0;
  return out.filter((s) => (total += s.text.length) <= MAX_TOTAL_CHARS);
}

/** The article's address on English Wikipedia, for the credit link. */
export function articleUrl(title: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
}
