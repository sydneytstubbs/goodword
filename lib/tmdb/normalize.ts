// TMDB responses to Good Word's title shapes. Pure functions, so they're unit
// tested without the network. Only movies and shows pass; people and adult
// titles never do (PRD F3).
import type { Title, TitleType } from "@/components/domain/types";
import { resolveGenreAccent, type GenreAccent } from "@/lib/genre-accent";
import { movieGenres, tvGenres } from "./genres";

export type TmdbGenre = { id: number; name: string };

/** A row for the `titles` table (PRD 8). */
export type TitleRecord = {
  tmdb_id: number;
  media_type: TitleType;
  title: string;
  original_title: string | null;
  year: number | null;
  poster_path: string | null;
  genres: TmdbGenre[];
  runtime_minutes: number | null;
  seasons: number | null;
  overview: string | null;
  accent: GenreAccent;
};

type Raw = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : null);

export const MIN_QUERY = 2;
export const MAX_QUERY = 100;

/** Lowercased, trimmed, inner spaces collapsed: the cache key for a search. */
export function normalizeQuery(query: string): string {
  return query.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
}

export function titleKey(type: TitleType, tmdbId: number): string {
  return `${type}-${tmdbId}`;
}

export function yearOf(date: unknown): number | null {
  const match = typeof date === "string" ? date.match(/^(\d{4})-/) : null;
  return match ? Number(match[1]) : null;
}

function isType(v: unknown): v is TitleType {
  return v === "movie" || v === "tv";
}

/** One multi-search result, or null for people, adult titles, and anything malformed. */
function searchResultToTitle(raw: Raw): Title | null {
  const type = raw.media_type;
  const tmdbId = num(raw.id);
  if (!isType(type) || !tmdbId || raw.adult === true) return null;
  const name = str(type === "movie" ? raw.title : raw.name);
  if (!name) return null;
  const names = type === "movie" ? movieGenres : tvGenres;
  const genres = (Array.isArray(raw.genre_ids) ? raw.genre_ids : [])
    .map((id) => names[id as number])
    .filter((g): g is string => Boolean(g));
  const id = titleKey(type, tmdbId);
  const year = yearOf(type === "movie" ? raw.release_date : raw.first_air_date);
  const posterPath = str(raw.poster_path);
  return {
    id,
    type,
    tmdbId,
    name,
    ...(year ? { year } : {}),
    genres,
    accent: resolveGenreAccent(genres, id),
    ...(posterPath ? { posterPath } : {}),
  };
}

export function searchResultsToTitles(results: unknown): Title[] {
  if (!Array.isArray(results)) return [];
  const seen = new Set<string>();
  const titles: Title[] = [];
  for (const raw of results) {
    if (!raw || typeof raw !== "object") continue;
    const title = searchResultToTitle(raw as Raw);
    if (title && !seen.has(title.id)) {
      seen.add(title.id);
      titles.push(title);
    }
  }
  return titles;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

/** Typical episode runtime: TMDB's listed runtimes, else the latest episode's. */
function episodeRuntime(raw: Raw): number | null {
  const listed = (Array.isArray(raw.episode_run_time) ? raw.episode_run_time : []).map(num).filter((n): n is number => n !== null);
  const fromList = median(listed);
  if (fromList) return fromList;
  const last = raw.last_episode_to_air as Raw | null | undefined;
  return num(last?.runtime) ?? null;
}

/** Movie or TV details to a `titles` row, or null for adult or malformed titles. */
export function detailsToRecord(type: TitleType, raw: Raw): TitleRecord | null {
  const tmdbId = num(raw.id);
  if (!tmdbId || raw.adult === true) return null;
  const title = str(type === "movie" ? raw.title : raw.name);
  if (!title) return null;
  const genres = (Array.isArray(raw.genres) ? raw.genres : [])
    .filter((g): g is TmdbGenre => Boolean(g) && typeof g.id === "number" && typeof g.name === "string")
    .map(({ id, name }) => ({ id, name }));
  return {
    tmdb_id: tmdbId,
    media_type: type,
    title,
    original_title: str(type === "movie" ? raw.original_title : raw.original_name),
    year: yearOf(type === "movie" ? raw.release_date : raw.first_air_date),
    poster_path: str(raw.poster_path),
    genres,
    runtime_minutes: type === "movie" ? num(raw.runtime) : episodeRuntime(raw),
    seasons: type === "tv" ? num(raw.number_of_seasons) : null,
    overview: str(raw.overview),
    accent: resolveGenreAccent(
      genres.map((g) => g.name),
      titleKey(type, tmdbId),
    ),
  };
}

/** One billed actor on a title (PRD F16.12): the `titles.cast` json. */
export type CastMember = { id: number; name: string; character: string | null; profile_path: string | null };

/** The most cast a title keeps (F16.12). */
export const MAX_CAST = 10;

/** What a details call adds beyond the `titles` row's core: cast and outside ids (F16.12). */
export type TitleExtras = { cast: CastMember[]; imdb_id: string | null; wikidata_id: string | null };

function castMember(raw: Raw, character: string | null): CastMember | null {
  const id = num(raw?.id);
  const name = str(raw?.name);
  if (!id || !name || raw.adult === true) return null;
  return { id, name, character, profile_path: str(raw.profile_path) };
}

/**
 * The top billed cast from a details response that appended `credits` (movies)
 * or `aggregate_credits` (shows). Shows use the series' regulars across
 * seasons, with the character they played in the most episodes.
 */
export function castFrom(type: TitleType, raw: Raw): CastMember[] {
  const credits = (type === "movie" ? raw.credits : raw.aggregate_credits) as Raw | undefined;
  const list = credits && Array.isArray(credits.cast) ? (credits.cast as Raw[]) : [];
  const ordered = [...list].filter((c) => c && typeof c === "object").sort((a, b) => {
    const ao = typeof a.order === "number" ? a.order : Number.MAX_SAFE_INTEGER;
    const bo = typeof b.order === "number" ? b.order : Number.MAX_SAFE_INTEGER;
    return ao - bo;
  });
  const seen = new Set<number>();
  const cast: CastMember[] = [];
  for (const raw of ordered) {
    let character = str(raw.character);
    if (type === "tv" && Array.isArray(raw.roles)) {
      const best = (raw.roles as Raw[])
        .filter((r) => r && str(r.character))
        .sort((a, b) => (num(b.episode_count) ?? 0) - (num(a.episode_count) ?? 0))[0];
      character = best ? str(best.character) : null;
    }
    const member = castMember(raw, character);
    if (!member || seen.has(member.id)) continue;
    seen.add(member.id);
    cast.push(member);
    if (cast.length === MAX_CAST) break;
  }
  return cast;
}

/** IMDb and Wikidata ids from an appended `external_ids`, when they look right. */
export function externalIdsFrom(raw: Raw): Pick<TitleExtras, "imdb_id" | "wikidata_id"> {
  const ids = raw.external_ids as Raw | undefined;
  const imdb = str(ids?.imdb_id) ?? str(raw.imdb_id);
  const wikidata = str(ids?.wikidata_id);
  return {
    imdb_id: imdb && /^tt\d{1,10}$/.test(imdb) ? imdb : null,
    wikidata_id: wikidata && /^Q\d{1,12}$/.test(wikidata) ? wikidata : null,
  };
}

/** Cast and outside ids from a details response (F16.12). */
export function detailsToExtras(type: TitleType, raw: Raw): TitleExtras {
  return { cast: castFrom(type, raw), ...externalIdsFrom(raw) };
}

/** A `titles.cast` value read back from the database, cleaned the same way. */
export function castFromRow(value: unknown): CastMember[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .map((raw) => (raw && typeof raw === "object" ? castMember(raw as Raw, str((raw as Raw).character)) : null))
    .filter((m): m is CastMember => m !== null)
    .slice(0, MAX_CAST);
}

/** A cached row to the shape components use. */
export function recordToTitle(record: Omit<TitleRecord, "overview" | "original_title">): Title {
  return {
    id: titleKey(record.media_type, record.tmdb_id),
    type: record.media_type,
    tmdbId: record.tmdb_id,
    name: record.title,
    ...(record.year ? { year: record.year } : {}),
    ...(record.runtime_minutes ? { runtime: record.runtime_minutes } : {}),
    ...(record.seasons ? { seasons: record.seasons } : {}),
    genres: record.genres.map((g) => g.name),
    accent: record.accent,
    ...(record.poster_path ? { posterPath: record.poster_path } : {}),
  };
}

/** A streaming service, rental store, or shop (TMDB watch providers, from JustWatch). */
export type Provider = { id: number; name: string; logo: string | null };

/** Where to watch one title in one region (PRD F6, 9.2): the `watch_providers` row. */
export type WatchProviders = {
  /** Included with a subscription, free, or free with ads. */
  stream: Provider[];
  rent: Provider[];
  buy: Provider[];
  /** TMDB's where-to-watch page for the title in this region. */
  link: string | null;
};

export const NO_PROVIDERS: WatchProviders = { stream: [], rent: [], buy: [], link: null };

function providerList(...lists: unknown[]): Provider[] {
  const seen = new Map<number, Provider & { priority: number }>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list as Raw[]) {
      const id = num(raw?.provider_id);
      const name = str(raw?.provider_name);
      if (!id || !name || seen.has(id)) continue;
      const priority = typeof raw.display_priority === "number" ? raw.display_priority : Number.MAX_SAFE_INTEGER;
      seen.set(id, { id, name, logo: str(raw.logo_path), priority });
    }
  }
  return [...seen.values()].sort((a, b) => a.priority - b.priority).map(({ id, name, logo }) => ({ id, name, logo }));
}

/** One region's providers from `/{type}/{id}/watch/providers`, in TMDB's display order. */
export function providersForRegion(raw: Raw, region: string): WatchProviders {
  const results = raw.results as Record<string, Raw> | undefined;
  const entry = results && typeof results === "object" ? results[region] : undefined;
  if (!entry || typeof entry !== "object") return NO_PROVIDERS;
  const link = str(entry.link);
  return {
    stream: providerList(entry.flatrate, entry.free, entry.ads),
    rent: providerList(entry.rent),
    buy: providerList(entry.buy),
    link: link && /^https:\/\//.test(link) ? link : null,
  };
}

/**
 * Every streaming service TMDB lists in one region, from
 * `/watch/providers/{movie,tv}`, in that region's display order (Settings ›
 * Streaming services, P1).
 */
export function regionProviders(region: string, ...raws: Raw[]): Provider[] {
  const seen = new Map<number, Provider & { priority: number }>();
  for (const raw of raws) {
    if (!Array.isArray(raw?.results)) continue;
    for (const entry of raw.results as Raw[]) {
      const id = num(entry?.provider_id);
      const name = str(entry?.provider_name);
      if (!id || !name) continue;
      const priorities = entry.display_priorities as Record<string, unknown> | undefined;
      const local = priorities && typeof priorities[region] === "number" ? (priorities[region] as number) : null;
      if (priorities && local === null) continue;
      const priority = local ?? (typeof entry.display_priority === "number" ? entry.display_priority : Number.MAX_SAFE_INTEGER);
      const known = seen.get(id);
      if (!known || priority < known.priority) seen.set(id, { id, name, logo: str(entry.logo_path), priority });
    }
  }
  return [...seen.values()].sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name)).map(({ id, name, logo }) => ({ id, name, logo }));
}
