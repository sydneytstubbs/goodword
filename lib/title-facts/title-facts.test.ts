import { describe, expect, it, vi } from "vitest";
import { articleSections, articleUrl, kindsFor, normalizeText } from "@/lib/wikipedia/sections";
import { runTitleFacts, type FactsDeps } from "./run";
import { factsFromRow, verifyFacts } from "./verify";

// Title facts (PRD F16.12), with an invented article about the project's
// sample film Moth Season (CLAUDE.md). No network and no model.

const ARTICLE = `Moth Season is a 2025 film directed by Bea Luis.

== Plot ==
Priya moves to a lakeside town. In the end, the lighthouse keeper turns out to be her mother.

== Production ==
=== Development ===
The script began as a radio play that Bea Luis wrote while working night shifts at a ferry terminal.

=== Casting ===
Tess was cast after sending an audition tape recorded on a phone in a laundromat.

=== Filming ===
Principal photography took place over 31 nights in a real lakeside town, using only practical lights.

== Themes ==
Critics read the film as a response to the 2020s housing crisis, with the town's empty summer homes standing in for absent owners.

== Release ==
The film premiered at a small festival and was released in cinemas during a national strike by projectionists.

== Reception ==
Critics at the time called it a quiet portrait of a town that only exists for half the year.

== Legacy ==
Several lakeside towns later held "moth nights" with the lights off in its honour.

== Cast ==
* Priya as Priya
* Tess as the keeper

== References ==
1. A newspaper, 2025.
`;

describe("article sections", () => {
  const sections = articleSections(ARTICLE);
  const headings = sections.map((s) => s.heading);

  it("never passes the plot, the cast list, or references", () => {
    expect(headings.some((h) => /Plot|Cast$|References/.test(h))).toBe(false);
    expect(sections.some((s) => s.text.includes("her mother"))).toBe(false);
  });

  it("keeps production subsections under their parent, as Behind the scenes", () => {
    expect(headings).toContain("Production › Casting");
    expect(sections.find((s) => s.heading === "Production › Filming")?.kinds).toEqual(["behind"]);
  });

  it("marks context sections Why it matters, and release as both", () => {
    expect(sections.find((s) => s.heading === "Themes")?.kinds).toEqual(["matters"]);
    expect(sections.find((s) => s.heading === "Legacy")?.kinds).toEqual(["matters"]);
    expect(sections.find((s) => s.heading === "Release")?.kinds).toEqual(["matters", "behind"]);
  });

  it("leaves out the lead, and drops sections under a parent that's never read", () => {
    expect(sections.some((s) => s.text.startsWith("Moth Season is"))).toBe(false);
    expect(articleSections("== Plot ==\n=== Production ===\nA long enough sentence about filming in a real lakeside town.")).toEqual([]);
  });

  it("classifies headings", () => {
    expect(kindsFor("Synopsis")).toBeNull();
    expect(kindsFor("Episodes")).toBeNull();
    expect(kindsFor("Historical accuracy")).toEqual(["matters"]);
    expect(kindsFor("Trivia")).toEqual([]);
  });

  it("makes quotes and spaces uniform, and builds the article link", () => {
    expect(normalizeText("“moth  nights”\n— here")).toBe('"moth nights" - here');
    expect(articleUrl("Moth Season (film)")).toBe("https://en.wikipedia.org/wiki/Moth_Season_(film)");
  });
});

describe("checking facts", () => {
  const sections = articleSections(ARTICLE);
  const good = {
    text: "Bea Luis first wrote it as a radio play during night shifts at a ferry terminal.",
    source_sentence: "The script began as a radio play that Bea Luis wrote while working night shifts at a ferry terminal.",
    section: "Production › Development",
  };

  it("keeps a fact whose sentence is in an allowed section", () => {
    expect(verifyFacts({ behind: [good] }, sections).behind).toEqual([good]);
  });

  it("drops a fact whose sentence isn't in the article word for word", () => {
    const madeUp = { ...good, source_sentence: "The script began as a stage play that Bea Luis wrote on a train." };
    expect(verifyFacts({ behind: [madeUp] }, sections).behind).toEqual([]);
  });

  it("drops a fact from the plot, even quoted exactly", () => {
    const spoiler = {
      text: "The lighthouse keeper is her mother.",
      source_sentence: "In the end, the lighthouse keeper turns out to be her mother.",
      section: "Plot",
    };
    expect(verifyFacts({ matters: [spoiler], behind: [spoiler] }, sections)).toEqual({ matters: [], behind: [] });
  });

  it("drops a fact filed under the wrong kind", () => {
    expect(verifyFacts({ matters: [good] }, sections).matters).toEqual([]);
  });

  it("finds the right section when the model names the wrong one", () => {
    const kept = verifyFacts({ behind: [{ ...good, section: "Production" }] }, sections).behind;
    expect(kept[0]?.section).toBe("Production › Development");
  });

  it("drops pitches, exclamation marks, and repeats, and keeps at most 3", () => {
    const filming = {
      text: "They shot it over 31 nights using only practical lights.",
      source_sentence: "Principal photography took place over 31 nights in a real lakeside town, using only practical lights.",
      section: "Production › Filming",
    };
    const casting = {
      text: "Tess sent in an audition tape filmed on a phone in a laundromat.",
      source_sentence: "Tess was cast after sending an audition tape recorded on a phone in a laundromat.",
      section: "Production › Casting",
    };
    const release = {
      text: "It reached cinemas during a national projectionists' strike.",
      source_sentence: "The film premiered at a small festival and was released in cinemas during a national strike by projectionists.",
      section: "Release",
    };
    const kept = verifyFacts(
      {
        behind: [
          { ...good, text: "You should watch it for the ferry terminal origin story." },
          { ...good, text: "Made from a radio play!" },
          good,
          { ...good, text: "Again, the radio play." },
          filming,
          casting,
          release,
        ],
      },
      sections,
    ).behind;
    expect(kept.map((f) => f.text)).toEqual([good.text, filming.text, casting.text]);
  });

  it("reads stored facts back, cleaned", () => {
    expect(factsFromRow(null)).toEqual({ matters: [], behind: [] });
    expect(factsFromRow({ matters: [{ text: "Watch it!", source_sentence: "x", section: "y" }], behind: [good] })).toEqual({ matters: [], behind: [good] });
  });
});

describe("a facts run", () => {
  const article = { title: "Moth Season (film)", revision: 123, extract: ARTICLE, url: "" };
  const fact = {
    text: "Critics read it as a response to the 2020s housing crisis.",
    source_sentence:
      "Critics read the film as a response to the 2020s housing crisis, with the town's empty summer homes standing in for absent owners.",
    section: "Themes",
  };
  const deps = (overrides: Partial<FactsDeps> = {}): FactsDeps => ({
    articleFor: vi.fn(async () => "Moth Season (film)"),
    fetchArticle: vi.fn(async () => article),
    pick: vi.fn(async () => ({ reply: { matters: [fact], behind: [] }, inputTokens: 3000, outputTokens: 200 })),
    model: "test-model",
    ...overrides,
  });
  const title = { title: "Moth Season", year: 2025, type: "movie" as const, wikidataId: "Q123" };

  it("stores checked facts with the article and the token counts", async () => {
    const outcome = await runTitleFacts(title, deps());
    expect(outcome).toMatchObject({
      status: "ready",
      reason: null,
      wikipedia_title: "Moth Season (film)",
      wikipedia_revision: 123,
      model: "test-model",
      input_tokens: 3000,
      output_tokens: 200,
    });
    expect(outcome.facts.matters).toEqual([fact]);
  });

  it("makes no model call without a Wikidata id or an article", async () => {
    const noId = deps();
    expect((await runTitleFacts({ ...title, wikidataId: null }, noId)).reason).toBe("no_wikidata");
    expect(noId.pick).not.toHaveBeenCalled();
    const noArticle = deps({ articleFor: vi.fn(async () => null) });
    expect(await runTitleFacts(title, noArticle)).toMatchObject({ status: "none", reason: "no_article" });
    expect(noArticle.pick).not.toHaveBeenCalled();
  });

  it("sends the model no plot", async () => {
    const d = deps();
    await runTitleFacts(title, d);
    const sent = JSON.stringify((d.pick as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(sent).not.toContain("her mother");
  });

  it("records none when every fact fails the check, and failed when a service is down", async () => {
    const unchecked = deps({ pick: vi.fn(async () => ({ reply: { matters: [{ ...fact, source_sentence: "Not in the article at all, really." }], behind: [] }, inputTokens: 1, outputTokens: 1 })) });
    expect(await runTitleFacts(title, unchecked)).toMatchObject({ status: "none", reason: "no_facts" });
    const down = deps({ fetchArticle: vi.fn(async () => Promise.reject(new Error("503"))) });
    expect(await runTitleFacts(title, down)).toMatchObject({ status: "failed", reason: "wikipedia" });
    const modelDown = deps({ pick: vi.fn(async () => Promise.reject(Object.assign(new Error("x"), { reason: "unavailable" }))) });
    expect(await runTitleFacts(title, modelDown)).toMatchObject({ status: "failed", reason: "model_unavailable" });
  });
});
