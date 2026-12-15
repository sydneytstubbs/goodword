import { describe, expect, it } from "vitest";
import type { ListCard, Title } from "@/components/domain/types";
import {
  article,
  clearFilters,
  DEFAULT_FILTERS,
  filterList,
  filtersToQuery,
  genreCounts,
  genreFamilies,
  hasViewerCards,
  isFiltered,
  mergeServiceVariants,
  noResultsSubject,
  parseFilters,
  peopleCounts,
  serviceCounts,
  serviceFamilyName,
  toggle,
  type Filters,
} from "./filters";

// Invented titles and people only (CLAUDE.md). Netflix is 8 and Hulu is 15, as on TMDB.
const NETFLIX = 8;
const HULU = 15;
const JONAH = "00000000-0000-4000-8000-00000000000a";
const services = [
  { id: NETFLIX, name: "Netflix" },
  { id: HULU, name: "Hulu" },
  { id: 337, name: "Disney Plus" },
];

function card(name: string, type: Title["type"], opts: Partial<Title> & { services?: number[]; people?: number; at?: string; groupIds?: string[] } = {}): ListCard {
  const { services: s, people = 1, at = "2026-09-01T00:00:00Z", groupIds, ...title } = opts;
  return {
    title: { id: `${type}-${name.length}${name[0]}`, type, name, genres: [], accent: "plum", ...title },
    goodWords: Array.from({ length: people }, (_, i) => ({ person: { id: `p${i}`, name: `Person ${i}` }, at: new Date(at) })),
    ...(s ? { services: s } : {}),
    ...(groupIds ? { groupIds } : {}),
  };
}

const list: ListCard[] = [
  card("The Night Ferry", "tv", { genres: ["Drama", "Mystery"], runtime: 52, services: [NETFLIX], at: "2026-09-05T00:00:00Z", groupIds: ["g1"] }),
  card("Low Tide Club", "movie", { genres: ["Comedy"], runtime: 104, services: [NETFLIX, HULU], people: 3, at: "2026-09-04T00:00:00Z", groupIds: ["g2"] }),
  card("Grandma's Heist", "movie", { genres: ["Comedy", "Crime"], runtime: 131, services: [HULU], people: 2, at: "2026-09-03T00:00:00Z" }),
  card("Moth Season", "movie", { genres: ["Horror"], services: [NETFLIX], people: 3, at: "2026-09-02T00:00:00Z", groupIds: ["g1", "g2"] }),
  card("Bea's Kitchen", "tv", { genres: ["Comedy"], runtime: 24, at: "2026-09-01T00:00:00Z" }),
];

const names = (cards: ListCard[]) => cards.map((c) => c.title.name);
const params = (query: string) => new URLSearchParams(query);
const f = (partial: Partial<Filters>): Filters => ({ ...DEFAULT_FILTERS, ...partial });

describe("URL state (PRD 6.3)", () => {
  it("round-trips every filter, leaving defaults out", () => {
    const filters = f({
      type: "movie",
      services: [NETFLIX, HULU],
      genres: ["Comedy", "Sci-fi"],
      length: 120,
      sort: "vouched",
      people: [JONAH],
      hideMine: true,
    });
    const query = filtersToQuery(filters);
    expect(query).toBe(`?type=movie&services=8,15&genres=Comedy,Sci-fi&length=120&sort=vouched&people=${JONAH}&hide=mine`);
    expect(parseFilters(params(query))).toEqual(filters);
    expect(filtersToQuery(f({ length: "season" }))).toBe("?length=season");
    expect(parseFilters(params("length=season")).length).toBe("season");
    expect(filtersToQuery(DEFAULT_FILTERS)).toBe("");
  });

  it("reads an old link's TMDB genre as its families", () => {
    expect(parseFilters(params("genres=Action+%26+Adventure,Drama")).genres).toEqual(["Action", "Adventure", "Drama"]);
  });

  it("ignores anything malformed rather than failing", () => {
    expect(parseFilters(params("type=cartoon&services=netflix,0,8,8&length=45&sort=oldest&groups=nope&people=nope&hide=all"))).toEqual(
      f({ services: [NETFLIX] }),
    );
  });

  it("clears filters but keeps the sort", () => {
    const filters = f({ type: "tv", services: [HULU], sort: "vouched" });
    expect(isFiltered(filters)).toBe(true);
    expect(clearFilters(filters)).toEqual(f({ sort: "vouched" }));
    expect(isFiltered(f({ sort: "vouched" }))).toBe(false);
  });

  it("toggles a chip on and off", () => {
    expect(toggle([NETFLIX], HULU)).toEqual([NETFLIX, HULU]);
    expect(toggle([NETFLIX, HULU], NETFLIX)).toEqual([HULU]);
  });
});

describe("filter logic (DS 5.6)", () => {
  it("ORs within a category and ANDs across them", () => {
    expect(names(filterList(list, f({ services: [NETFLIX, HULU] })).cards)).toEqual([
      "The Night Ferry",
      "Low Tide Club",
      "Grandma's Heist",
      "Moth Season",
    ]);
    expect(names(filterList(list, f({ type: "movie", services: [NETFLIX] })).cards)).toEqual(["Low Tide Club", "Moth Season"]);
    expect(names(filterList(list, f({ type: "movie", services: [NETFLIX], genres: ["Comedy"], length: 120 })).cards)).toEqual([
      "Low Tide Club",
    ]);
  });

  it("uses episode runtime for shows, and leaves out unknown runtimes, counting them", () => {
    const under30 = filterList(list, f({ length: 30 }));
    expect(names(under30.cards)).toEqual(["Bea's Kitchen"]);
    expect(under30.unknownLength).toBe(1);
    expect(filterList(list, f({ length: 30, type: "tv" })).unknownLength).toBe(0);
    expect(filterList(list, f({})).unknownLength).toBe(0);
  });

  it("never matches a service filter while a title's services are unknown", () => {
    expect(names(filterList(list, f({ services: [337] })).cards)).toEqual([]);
  });

  it("shows only titles on one of your services with On my services (P1)", () => {
    const mine = f({ mine: true, myServices: [HULU] });
    expect(names(filterList(list, mine).cards)).toEqual(["Low Tide Club", "Grandma's Heist"]);
    expect(names(filterList(list, f({ mine: true, myServices: [] })).cards)).toEqual([]);
    expect(isFiltered(mine)).toBe(true);
    expect(filtersToQuery(mine)).toBe("?mine=1");
    expect(parseFilters(params("mine=1")).mine).toBe(true);
    expect(clearFilters(mine)).toEqual(f({ myServices: [HULU] }));
  });

  it("leaves a show with one season, and never a movie or an unknown count (v1.9.0)", () => {
    const shows = [
      card("Low Tide Club", "tv", { seasons: 1 }),
      card("Moth Season", "tv", { seasons: 3 }),
      card("Bea's Kitchen", "tv"),
      card("Grandma's Heist", "movie", { runtime: 90 }),
    ];
    const oneSeason = filterList(shows, f({ length: "season" }));
    expect(names(oneSeason.cards)).toEqual(["Low Tide Club"]);
    // Only runtime filters count titles left out for an unknown length.
    expect(oneSeason.unknownLength).toBe(0);
  });

  it("matches a genre by its family, across movie and TV names", () => {
    const mixed = [
      card("The Night Ferry", "tv", { genres: ["Sci-Fi & Fantasy"] }),
      card("Moth Season", "movie", { genres: ["Science Fiction", "Horror"] }),
      card("Low Tide Club", "movie", { genres: ["Comedy"] }),
    ];
    expect(names(filterList(mixed, f({ genres: ["Sci-fi"] })).cards)).toEqual(["The Night Ferry", "Moth Season"]);
    expect(genreCounts(mixed, f({}))).toEqual([
      { name: "Sci-fi", count: 2 },
      { name: "Comedy", count: 1 },
      { name: "Fantasy", count: 1 },
      { name: "Horror", count: 1 },
    ]);
  });

  it("filters by who recommended it, and leaves out what you've recommended", () => {
    const you = { id: "you", name: "You" };
    const jonah = { id: JONAH, name: "Jonah" };
    const tess = { id: "tess", name: "Tess" };
    const at = new Date("2026-09-01T00:00:00Z");
    const cards: ListCard[] = [
      { ...card("The Night Ferry", "tv"), goodWords: [{ person: jonah, at }, { person: you, at }] },
      { ...card("Low Tide Club", "movie"), goodWords: [{ person: tess, at }] },
      { ...card("Moth Season", "movie"), goodWords: [{ person: jonah, at }] },
    ];
    expect(names(filterList(cards, f({ people: [JONAH] })).cards)).toEqual(["The Night Ferry", "Moth Season"]);
    expect(names(filterList(cards, f({ hideMine: true, viewerId: "you" })).cards)).toEqual(["Low Tide Club", "Moth Season"]);
    expect(names(filterList(cards, f({ people: [JONAH], hideMine: true, viewerId: "you" })).cards)).toEqual(["Moth Season"]);
    // Without knowing who you are, nothing is yours to hide.
    expect(names(filterList(cards, f({ hideMine: true })).cards)).toHaveLength(3);
    expect(hasViewerCards(cards, "you")).toBe(true);
    expect(hasViewerCards(cards, "bea")).toBe(false);
    // You're never in Recommended by; counts follow the other filters.
    expect(peopleCounts(cards, f({ viewerId: "you", type: "movie" }))).toEqual([
      { id: JONAH, name: "Jonah", count: 1 },
      { id: "tess", name: "Tess", count: 1 },
    ]);
    expect(isFiltered(f({ people: [JONAH] }))).toBe(true);
    expect(clearFilters(f({ hideMine: true, viewerId: "you" }))).toEqual(f({ viewerId: "you" }));
  });

  it("filters My Recs by the groups a good word is shared into", () => {
    expect(names(filterList(list, f({ groups: ["g2"] })).cards)).toEqual(["Low Tide Club", "Moth Season"]);
  });

  it("sorts by most vouched, ties broken by newest", () => {
    expect(names(filterList(list, f({ sort: "vouched" })).cards)).toEqual([
      "Low Tide Club",
      "Moth Season",
      "Grandma's Heist",
      "The Night Ferry",
      "Bea's Kitchen",
    ]);
  });
});

describe("chip counts (PRD F5.4)", () => {
  it("ranks services by how common they are on the list, counting under the other filters", () => {
    const counts = serviceCounts(list, services, f({ type: "movie", services: [NETFLIX] }));
    expect(counts.map((s) => [s.name, s.total, s.count])).toEqual([
      ["Netflix", 3, 2],
      ["Hulu", 2, 2],
    ]);
  });

  it("lists genres present on the list, most common first", () => {
    expect(genreCounts(list, f({ type: "movie" }))).toEqual([
      { name: "Comedy", count: 2 },
      { name: "Crime", count: 1 },
      { name: "Drama", count: 0 },
      { name: "Horror", count: 1 },
      { name: "Mystery", count: 0 },
    ]);
  });
});

describe("families (v1.9.0)", () => {
  it("names a genre by its family, dropping TV Movie", () => {
    expect(genreFamilies(["Action & Adventure", "Action", "Kids", "TV Movie", "Drama"])).toEqual(["Action", "Adventure", "Family", "Drama"]);
  });

  it("names a service by its family", () => {
    expect(serviceFamilyName("Netflix Standard with Ads")).toBe("Netflix");
    expect(serviceFamilyName("Amazon Prime Video with Ads")).toBe("Amazon Prime Video");
    expect(serviceFamilyName("HBO Max Amazon Channel")).toBe("HBO Max");
    expect(serviceFamilyName("Paramount+ Apple TV Channel")).toBe("Paramount+");
    expect(serviceFamilyName("Starz Roku Premium Channel")).toBe("Starz");
    expect(serviceFamilyName("Peacock Premium Plus")).toBe("Peacock");
    expect(serviceFamilyName("Paramount Plus Essential")).toBe("Paramount Plus");
    expect(serviceFamilyName("Hulu")).toBe("Hulu");
  });

  it("shows one service per family, and keeps every id matching", () => {
    const ADS = 1796;
    const PARAMOUNT_CHANNEL = 582;
    const PARAMOUNT = 531;
    const merged = mergeServiceVariants(
      [
        card("The Night Ferry", "tv", { services: [ADS] }),
        card("Low Tide Club", "movie", { services: [NETFLIX, HULU] }),
        card("Moth Season", "movie", { services: [PARAMOUNT_CHANNEL] }),
        card("Bea's Kitchen", "tv", { services: [PARAMOUNT] }),
      ],
      [
        { id: ADS, name: "Netflix Standard with Ads" },
        { id: NETFLIX, name: "Netflix" },
        { id: HULU, name: "Hulu" },
        { id: PARAMOUNT_CHANNEL, name: "Paramount+ Amazon Channel" },
        { id: PARAMOUNT, name: "Paramount Plus" },
      ],
    );
    // Named by the plain service once it turns up, whatever came first.
    expect(merged.services).toEqual([
      { id: NETFLIX, name: "Netflix" },
      { id: HULU, name: "Hulu" },
      { id: PARAMOUNT, name: "Paramount Plus" },
    ]);
    expect(merged.cards.map((c) => c.services)).toEqual([[ADS, NETFLIX], [NETFLIX, HULU], [PARAMOUNT_CHANNEL, PARAMOUNT], [PARAMOUNT]]);
    // Netflix finds the ad plan's title; On my services with the ad plan's id still matches.
    expect(names(filterList(merged.cards, f({ services: [NETFLIX] })).cards)).toEqual(["The Night Ferry", "Low Tide Club"]);
    expect(names(filterList(merged.cards, f({ mine: true, myServices: [ADS] })).cards)).toEqual(["The Night Ferry"]);
    expect(serviceCounts(merged.cards, merged.services, f({})).map((s) => [s.name, s.total])).toEqual([
      ["Netflix", 2],
      ["Paramount Plus", 2],
      ["Hulu", 1],
    ]);
  });
});

describe("no-results copy (DS 6.6)", () => {
  const words = {
    movie: "movie",
    tv: "show",
    anythingOn: (s: string) => `anything on ${s}`,
    a: (noun: string) => `${article(noun)} ${noun}`,
  };
  const name = (id: number) => services.find((s) => s.id === id)?.name;

  it("names what was excluded", () => {
    expect(noResultsSubject(f({ type: "movie", services: [NETFLIX] }), name, words)).toBe("a Netflix movie");
    expect(noResultsSubject(f({ type: "tv", services: [NETFLIX, HULU] }), name, words)).toBe("a Netflix or Hulu show");
    expect(noResultsSubject(f({ type: "movie" }), name, words)).toBe("a movie");
    expect(noResultsSubject(f({ services: [HULU] }), name, words)).toBe("anything on Hulu");
  });

  it("falls back when genres or length are on, or a service is unknown", () => {
    expect(noResultsSubject(f({ type: "movie", genres: ["Comedy"] }), name, words)).toBeNull();
    expect(noResultsSubject(f({ length: 30 }), name, words)).toBeNull();
    expect(noResultsSubject(f({ services: [999] }), name, words)).toBeNull();
    expect(noResultsSubject(f({ type: "movie", mine: true }), name, words)).toBeNull();
    expect(noResultsSubject(f({ type: "movie", people: [JONAH] }), name, words)).toBeNull();
    expect(noResultsSubject(f({ length: "season" }), name, words)).toBeNull();
  });

  it("picks a or an", () => {
    expect(article("Apple TV+ movie")).toBe("an");
    expect(article("Netflix movie")).toBe("a");
  });
});

describe("view mode in the URL (DS 4.1.25)", () => {
  it("reads and writes ?layout=, and isn't a filter", () => {
    const parsed = parseFilters(new URLSearchParams("layout=grid&type=movie"));
    expect(parsed.layout).toBe("grid");
    expect(filtersToQuery(parsed)).toBe("?type=movie&layout=grid");
    expect(parseFilters(new URLSearchParams("layout=wide")).layout).toBeNull();
    expect(isFiltered({ ...parseFilters(new URLSearchParams("layout=single")) })).toBe(false);
    expect(clearFilters(parsed).layout).toBe("grid");
  });

  it("reads and writes Home's search as ?q=, keeps it when filters clear, and doesn't count it as a filter", () => {
    const parsed = parseFilters(new URLSearchParams("type=tv&q=night%20ferry"));
    expect(parsed.query).toBe("night ferry");
    expect(filtersToQuery(parsed)).toBe("?type=tv&q=night+ferry");
    expect(isFiltered(parseFilters(new URLSearchParams("q=moth")))).toBe(false);
    expect(clearFilters(parsed).query).toBe("night ferry");
    expect(filtersToQuery({ ...parsed, query: "  " })).toBe("?type=tv");
    expect(parseFilters(new URLSearchParams(`q=${"a".repeat(200)}`)).query).toHaveLength(80);
  });
});
