// List sorting and filtering (PRD F5.4, 6.3; DS 5.6). Pure, so the URL
// parsing, the filter logic, and the chip counts are unit tested, and the
// browser filters a loaded list instantly, even offline.
import type { Person, Service, ListCard, TitleType } from "@/components/domain/types";
import { parseLayout, type LayoutMode } from "@/lib/layout-mode";

export type TypeFilter = "all" | TitleType;
export type Sort = "newest" | "vouched";
/**
 * Under 30 minutes or under 2 hours (movie runtime, or typical episode
 * runtime), or a show with one season: something you can finish (v1.9.0).
 */
export type Length = 30 | 120 | "season";

export type Filters = {
  type: TypeFilter;
  /** TMDB provider ids. OR within services. */
  services: number[];
  /** TMDB genre names. OR within genres. */
  genres: string[];
  length: Length | null;
  sort: Sort;
  /** My Recs only: group ids it's shared into. OR within groups. */
  groups: string[];
  /** On my services (P1): only titles on a streaming service the viewer has. */
  mine: boolean;
  /** Recommended by: user ids. OR within people (v1.9.0). */
  people: string[];
  /** Leave out titles the viewer has recommended themselves (v1.9.0). */
  hideMine: boolean;
  /** The view mode (DS 4.1.25), null for the surface's default. Not a filter: it narrows nothing. */
  layout: LayoutMode | null;
  /** Home's search (F16.3, v1.16.0), "" for none. Searched apart from the filters, so not counted as one. */
  query: string;
  /** The viewer's services in their region, from Settings. Not part of the URL. */
  myServices: number[];
  /** The viewer, for hideMine. Not part of the URL. */
  viewerId: string;
};

export const DEFAULT_FILTERS: Filters = {
  type: "all",
  services: [],
  genres: [],
  length: null,
  sort: "newest",
  groups: [],
  mine: false,
  people: [],
  hideMine: false,
  layout: null,
  query: "",
  myServices: [],
  viewerId: "",
};

/** The longest search kept in the URL. */
export const QUERY_MAX = 80;

export const PAGE_SIZE = 24;

type Params = { get(name: string): string | null };

const list = (value: string | null) => (value ?? "").split(",").map((v) => v.trim()).filter(Boolean);
const unique = <T,>(values: T[]) => [...new Set(values)];

const UUID = /^[0-9a-f-]{36}$/i;

function parseLength(value: string | null): Length | null {
  if (value === "season") return "season";
  const minutes = Number(value);
  return minutes === 30 || minutes === 120 ? minutes : null;
}

/** Filters from the query string. Anything malformed is ignored, never an error. */
export function parseFilters(params: Params): Filters {
  const type = params.get("type");
  const sort = params.get("sort");
  return {
    type: type === "movie" || type === "tv" ? type : "all",
    services: unique(list(params.get("services")).filter((v) => /^[1-9]\d{0,8}$/.test(v)).map(Number)),
    // Old links may name a TMDB genre ("Action & Adventure"): read it as its families.
    genres: unique(genreFamilies(list(params.get("genres")).filter((v) => v.length <= 40))),
    length: parseLength(params.get("length")),
    sort: sort === "vouched" ? "vouched" : "newest",
    groups: unique(list(params.get("groups")).filter((v) => UUID.test(v))),
    mine: params.get("mine") === "1",
    people: unique(list(params.get("people")).filter((v) => UUID.test(v))),
    hideMine: params.get("hide") === "mine",
    layout: parseLayout(params.get("layout")),
    query: (params.get("q") ?? "").slice(0, QUERY_MAX),
    myServices: [],
    viewerId: "",
  };
}

/** The query string for filters, defaults left out, in a stable order (6.3). */
export function filtersToQuery(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.type !== "all") params.set("type", filters.type);
  if (filters.services.length) params.set("services", filters.services.join(","));
  if (filters.genres.length) params.set("genres", filters.genres.join(","));
  if (filters.length) params.set("length", String(filters.length));
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.groups.length) params.set("groups", filters.groups.join(","));
  if (filters.mine) params.set("mine", "1");
  if (filters.people.length) params.set("people", filters.people.join(","));
  if (filters.hideMine) params.set("hide", "mine");
  if (filters.layout) params.set("layout", filters.layout);
  if (filters.query.trim()) params.set("q", filters.query);
  const query = params.toString().replace(/%2C/g, ",");
  return query ? `?${query}` : "";
}

/** Anything narrowing the list (sort doesn't). */
export function isFiltered(filters: Filters): boolean {
  return (
    filters.type !== "all" ||
    filters.services.length > 0 ||
    filters.genres.length > 0 ||
    filters.length !== null ||
    filters.groups.length > 0 ||
    filters.mine ||
    filters.people.length > 0 ||
    filters.hideMine
  );
}

/** How many filters are on, each picked value counting once (the Filters button's count). */
export function activeCount(filters: Filters): number {
  return (
    (filters.type !== "all" ? 1 : 0) +
    filters.services.length +
    filters.genres.length +
    (filters.length ? 1 : 0) +
    filters.groups.length +
    (filters.mine ? 1 : 0) +
    filters.people.length +
    (filters.hideMine ? 1 : 0)
  );
}

export function clearFilters(filters: Filters): Filters {
  return { ...DEFAULT_FILTERS, sort: filters.sort, layout: filters.layout, query: filters.query, myServices: filters.myServices, viewerId: filters.viewerId };
}

export function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

// Genres (v1.9.0). TMDB names movie and TV genres differently ("Science
// Fiction" and "Sci-Fi & Fantasy", "Action" and "Action & Adventure"), so a
// list mixing both showed near-duplicates. Filters use one family name per
// kind of story. Names TMDB doesn't pair stay as they are.
const GENRE_FAMILIES: Record<string, string[]> = {
  "Action & Adventure": ["Action", "Adventure"],
  "Sci-Fi & Fantasy": ["Sci-fi", "Fantasy"],
  "Science Fiction": ["Sci-fi"],
  "War & Politics": ["War"],
  Kids: ["Family"],
  // Not a kind of story: a made-for-TV movie is still a drama or a comedy.
  "TV Movie": [],
};

/** A title's genres as filter families, in order, each once. */
export function genreFamilies(genres: string[]): string[] {
  return unique(genres.flatMap((g) => GENRE_FAMILIES[g] ?? [g]));
}

/** Whether a length filter is about runtime (so unknown runtimes are left out and counted). */
const byRuntime = (length: Length | null): length is 30 | 120 => typeof length === "number";

const viewerVouched = (card: ListCard, viewerId: string) => viewerId !== "" && card.goodWords.some((g) => g.person.id === viewerId);

type Category = "type" | "services" | "genres" | "length" | "groups" | "mine" | "people" | "hideMine";

const test: Record<Category, (card: ListCard, f: Filters) => boolean> = {
  type: (card, f) => f.type === "all" || card.title.type === f.type,
  services: (card, f) => f.services.length === 0 || f.services.some((id) => card.services?.includes(id)),
  genres: (card, f) => f.genres.length === 0 || genreFamilies(card.title.genres).some((g) => f.genres.includes(g)),
  // Unknown runtime or season count never matches a length filter (F5.4).
  length: (card, f) =>
    f.length === null ||
    (f.length === "season"
      ? card.title.type === "tv" && card.title.seasons === 1
      : card.title.runtime !== undefined && card.title.runtime <= f.length),
  groups: (card, f) => f.groups.length === 0 || f.groups.some((id) => card.groupIds?.includes(id)),
  // A title whose providers aren't known yet matches no service (F5.4).
  mine: (card, f) => !f.mine || f.myServices.some((id) => card.services?.includes(id)),
  people: (card, f) => f.people.length === 0 || card.goodWords.some((g) => f.people.includes(g.person.id)),
  hideMine: (card, f) => !f.hideMine || !viewerVouched(card, f.viewerId),
};

/** AND across categories, OR within one (DS 5.6). `except` leaves one category out, for its chip counts. */
export function matches(card: ListCard, filters: Filters, except?: Category): boolean {
  return (Object.keys(test) as Category[]).every((c) => c === except || test[c](card, filters));
}

const latest = (card: ListCard) => Math.max(0, ...card.goodWords.map((g) => g.at.getTime()));

/** Newest good word first; or most people first, ties broken by newest (F5.4). */
export function sortCards(cards: ListCard[], sort: Sort): ListCard[] {
  if (sort === "newest") return cards;
  return [...cards].sort((a, b) => b.goodWords.length - a.goodWords.length || latest(b) - latest(a));
}

export type FilteredList = {
  cards: ListCard[];
  /** With a length filter on: titles left out only because their runtime is unknown. */
  unknownLength: number;
};

export function filterList(cards: ListCard[], filters: Filters): FilteredList {
  const shown = cards.filter((card) => matches(card, filters));
  const unknownLength = byRuntime(filters.length)
    ? cards.filter((c) => c.title.runtime === undefined && matches(c, filters, "length")).length
    : 0;
  return { cards: sortCards(shown, filters.sort), unknownLength };
}

/**
 * Every streaming service on the list, most common first (ties by name),
 * with how many cards each would show given the other filters.
 */
export function serviceCounts(cards: ListCard[], services: Service[], filters: Filters): Array<Service & { count: number; total: number }> {
  const others = cards.filter((card) => matches(card, filters, "services"));
  return services
    .map((service) => ({
      ...service,
      total: cards.filter((c) => c.services?.includes(service.id)).length,
      count: others.filter((c) => c.services?.includes(service.id)).length,
    }))
    .filter((s) => s.total > 0)
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

/** Genre families present on the list, most common first, with counts given the other filters. */
export function genreCounts(cards: ListCard[], filters: Filters): Array<{ name: string; count: number }> {
  const totals = new Map<string, number>();
  for (const card of cards) for (const g of genreFamilies(card.title.genres)) totals.set(g, (totals.get(g) ?? 0) + 1);
  const others = cards.filter((card) => matches(card, filters, "genres"));
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => ({ name, count: others.filter((c) => genreFamilies(c.title.genres).includes(name)).length }));
}

/**
 * Everyone who recommended something on the list, other than the viewer,
 * on the most cards first (ties by name), with how many cards each would
 * show given the other filters (v1.9.0).
 */
export function peopleCounts(cards: ListCard[], filters: Filters): Array<Person & { count: number }> {
  const people = new Map<string, Person & { total: number }>();
  for (const card of cards) {
    for (const { person } of card.goodWords) {
      if (person.id === filters.viewerId) continue;
      const known = people.get(person.id);
      people.set(person.id, { ...person, total: (known?.total ?? 0) + 1 });
    }
  }
  const others = cards.filter((card) => matches(card, filters, "people"));
  return [...people.values()]
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
    .map(({ id, name }) => ({ id, name, count: others.filter((c) => c.goodWords.some((g) => g.person.id === id)).length }));
}

/** Whether the viewer has recommended anything on the list, so "Hide ones I've recommended" can do something. */
export function hasViewerCards(cards: ListCard[], viewerId: string): boolean {
  return cards.some((card) => viewerVouched(card, viewerId));
}

// Streaming services (v1.9.0). TMDB lists each plan and reseller as its own
// provider: "Netflix" and "Netflix Standard with Ads", "HBO Max" and "HBO Max
// Amazon Channel". To a person choosing what to watch they're one service,
// so the filter shows one chip per family. Matching is by name.
const SERVICE_VARIANT = [
  /\s+(?:standard|basic|premium)?\s*with\s+ads$/i,
  /\s+(?:amazon|apple\s+tv|roku\s+premium|youtube)\s+channel$/i,
  /\s+(?:essential|premium(?:\s+plus)?)$/i,
];

/** A service's family name: "Paramount+ Amazon Channel" is "Paramount+". */
export function serviceFamilyName(name: string): string {
  let family = name.trim();
  for (const variant of SERVICE_VARIANT) {
    const stripped = family.replace(variant, "").trim();
    if (stripped) family = stripped;
  }
  return family;
}

/** "Paramount+" and "Paramount Plus" are one family. */
const familyKey = (name: string) => serviceFamilyName(name).toLowerCase().replace(/\+/g, " plus").replace(/\s+/g, " ").trim();

/**
 * One service per family, named by the plain service when it's on the list
 * (else the first variant, in TMDB's order). Each card keeps its own provider
 * ids and gains its families' ids, so both the services filter and On my
 * services (whose ids come from Settings) keep matching.
 */
export function mergeServiceVariants(cards: ListCard[], services: Service[]): { cards: ListCard[]; services: Service[] } {
  const families = new Map<string, Service & { plain: boolean }>();
  for (const service of services) {
    const key = familyKey(service.name);
    const known = families.get(key);
    const name = serviceFamilyName(service.name);
    const plain = name === service.name;
    // The first of a family names it, until the plain service turns up.
    if (!known || (plain && !known.plain)) families.set(key, { id: service.id, name, plain });
  }
  const familyOf = new Map(services.map((s) => [s.id, families.get(familyKey(s.name))!.id]));
  return {
    cards: cards.map((card) =>
      card.services ? { ...card, services: unique([...card.services, ...card.services.map((id) => familyOf.get(id) ?? id)]) } : card,
    ),
    services: [...families.values()].map(({ id, name }) => ({ id, name })),
  };
}

/**
 * What a no-results group list names: "a Netflix movie", "a Netflix or Hulu
 * show", "a movie", "anything on Netflix". Null when genres, length, or groups
 * are on too, which the filter bar above already shows.
 */
export function noResultsSubject(
  filters: Filters,
  serviceName: (id: number) => string | undefined,
  words: { movie: string; tv: string; anythingOn: (services: string) => string; a: (noun: string) => string },
): string | null {
  if (filters.genres.length || filters.length !== null || filters.groups.length || filters.mine || filters.people.length || filters.hideMine) return null;
  const names = filters.services.map(serviceName).filter((n): n is string => Boolean(n));
  if (names.length !== filters.services.length) return null;
  const services = orList(names);
  if (filters.type === "all") return names.length ? words.anythingOn(services) : null;
  const noun = filters.type === "movie" ? words.movie : words.tv;
  return words.a(names.length ? `${services} ${noun}` : noun);
}

const disjunction = new Intl.ListFormat("en", { style: "long", type: "disjunction" });

function orList(names: string[]): string {
  return disjunction.format(names);
}

/** "a" or "an", by the next word's first letter. Good enough for service names and "movie" or "show". */
export function article(phrase: string): "a" | "an" {
  return /^[aeiou]/i.test(phrase) ? "an" : "a";
}
