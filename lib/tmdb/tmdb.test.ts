import { describe, expect, it } from "vitest";
import { RateLimit } from "@/lib/rate-limit";
import { headshotSrc, headshotSrcSet, heroSrcSet, posterSrc, posterSrcSet } from "./images";
import { castFromRow, detailsToExtras, detailsToRecord, normalizeQuery, providersForRegion, recordToTitle, regionProviders, searchResultsToTitles, yearOf } from "./normalize";
import { SearchCache } from "./search-cache";

// TMDB shapes are invented here, with the project's sample titles (CLAUDE.md).

describe("search results", () => {
  const results = [
    { media_type: "tv", id: 101, name: "The Night Ferry", first_air_date: "2024-03-01", genre_ids: [18, 9648], poster_path: "/ferry.jpg" },
    { media_type: "movie", id: 202, title: "Moth Season", release_date: "2025-10-31", genre_ids: [27], poster_path: null },
    { media_type: "person", id: 303, name: "Priya" },
    { media_type: "movie", id: 404, title: "Not for here", adult: true, genre_ids: [] },
    { media_type: "movie", id: 505, title: "Grandma's Heist", release_date: "", genre_ids: [80, 35] },
    { media_type: "tv", id: 101, name: "The Night Ferry", first_air_date: "2024-03-01", genre_ids: [18] },
    { media_type: "movie", id: 606, title: "  ", genre_ids: [] },
  ];
  const titles = searchResultsToTitles(results);

  it("keeps only movies and shows, never people or adult titles", () => {
    expect(titles.map((t) => t.id)).toEqual(["tv-101", "movie-202", "movie-505"]);
  });

  it("keeps TMDB's relevance order and drops duplicates", () => {
    expect(titles[0].name).toBe("The Night Ferry");
    expect(titles.filter((t) => t.id === "tv-101")).toHaveLength(1);
  });

  it("maps genre ids to names by media type, and sets the accent from the first", () => {
    expect(titles[0]).toMatchObject({ type: "tv", tmdbId: 101, year: 2024, genres: ["Drama", "Mystery"], accent: "plum", posterPath: "/ferry.jpg" });
    expect(titles[1]).toMatchObject({ genres: ["Horror"], accent: "clay" });
    expect(titles[1].posterPath).toBeUndefined();
  });

  it("leaves the year out when TMDB has no date", () => {
    expect(titles[2].year).toBeUndefined();
    expect(yearOf("")).toBeNull();
    expect(yearOf("1999-10-15")).toBe(1999);
  });

  it("returns nothing for a malformed response", () => {
    expect(searchResultsToTitles(undefined)).toEqual([]);
    expect(searchResultsToTitles([null, 3, "x"])).toEqual([]);
  });
});

describe("details", () => {
  it("builds a titles row for a film", () => {
    const record = detailsToRecord("movie", {
      id: 505,
      title: "Grandma's Heist",
      original_title: "Grandma's Heist",
      release_date: "2022-05-06",
      runtime: 104,
      genres: [
        { id: 80, name: "Crime" },
        { id: 35, name: "Comedy" },
      ],
      poster_path: "/heist.jpg",
      overview: "A retiree plans one last job.",
    });
    expect(record).toEqual({
      tmdb_id: 505,
      media_type: "movie",
      title: "Grandma's Heist",
      original_title: "Grandma's Heist",
      year: 2022,
      poster_path: "/heist.jpg",
      genres: [
        { id: 80, name: "Crime" },
        { id: 35, name: "Comedy" },
      ],
      runtime_minutes: 104,
      seasons: null,
      overview: "A retiree plans one last job.",
      accent: "moss",
    });
  });

  it("uses a show's typical episode runtime, or its latest episode's", () => {
    const listed = detailsToRecord("tv", { id: 101, name: "The Night Ferry", episode_run_time: [52, 45, 60], number_of_seasons: 3, genres: [] });
    expect(listed).toMatchObject({ runtime_minutes: 52, seasons: 3 });
    const fromLast = detailsToRecord("tv", { id: 102, name: "Low Tide Club", episode_run_time: [], last_episode_to_air: { runtime: 24 }, genres: [] });
    expect(fromLast?.runtime_minutes).toBe(24);
    const unknown = detailsToRecord("tv", { id: 103, name: "Low Tide Club", episode_run_time: [], last_episode_to_air: null, genres: [] });
    expect(unknown?.runtime_minutes).toBeNull();
  });

  it("falls back to a tone from the title id when the genre isn't mapped", () => {
    const record = detailsToRecord("movie", { id: 707, title: "Moth Season", genres: [] });
    const again = detailsToRecord("movie", { id: 707, title: "Moth Season", genres: [] });
    expect(record?.accent).toMatch(/^(clay|ochre|moss|plum)$/);
    expect(again?.accent).toBe(record?.accent);
  });

  it("refuses adult and nameless titles", () => {
    expect(detailsToRecord("movie", { id: 1, title: "x", adult: true })).toBeNull();
    expect(detailsToRecord("movie", { id: 1 })).toBeNull();
  });

  it("round-trips a row to the shape components use, with the same id as search", () => {
    const record = detailsToRecord("tv", { id: 101, name: "The Night Ferry", first_air_date: "2024-03-01", number_of_seasons: 2, genres: [{ id: 18, name: "Drama" }], poster_path: "/f.jpg" })!;
    const [fromSearch] = searchResultsToTitles([{ media_type: "tv", id: 101, name: "The Night Ferry", first_air_date: "2024-03-01", genre_ids: [18] }]);
    const title = recordToTitle(record);
    expect(title).toMatchObject({ id: fromSearch.id, type: "tv", name: "The Night Ferry", year: 2024, seasons: 2, genres: ["Drama"], posterPath: "/f.jpg" });
    expect(title.accent).toBe(fromSearch.accent);
  });
});

describe("queries", () => {
  it("normalizes case and spacing for the cache key", () => {
    expect(normalizeQuery("  The   Night  FERRY ")).toBe("the night ferry");
  });
});

describe("search cache", () => {
  const titles = searchResultsToTitles([{ media_type: "tv", id: 101, name: "The Night Ferry", genre_ids: [] }]);

  it("serves a query for 5 minutes, then asks again", () => {
    const cache = new SearchCache();
    cache.set("night", titles, 0);
    expect(cache.get("night", 4 * 60_000)).toBe(titles);
    expect(cache.get("night", 5 * 60_000 + 1)).toBeUndefined();
  });

  it("drops the oldest queries past its size", () => {
    const cache = new SearchCache(60_000, 2);
    cache.set("a", titles, 0);
    cache.set("b", titles, 0);
    cache.set("c", titles, 0);
    expect(cache.get("a", 1)).toBeUndefined();
    expect(cache.get("c", 1)).toBe(titles);
  });
});

describe("rate limit", () => {
  it("allows 60 a minute per person, then refuses until the window moves", () => {
    const limit = new RateLimit(60, 60_000);
    for (let i = 0; i < 60; i++) expect(limit.take("priya", i)).toBe(true);
    expect(limit.take("priya", 100)).toBe(false);
    expect(limit.take("jonah", 100)).toBe(true);
    expect(limit.take("priya", 60_001)).toBe(true);
  });
});

describe("poster images", () => {
  it("builds TMDB size variants", () => {
    expect(posterSrc("/f.jpg")).toBe("https://image.tmdb.org/t/p/w342/f.jpg");
    expect(posterSrcSet("/f.jpg")).toBe(
      "https://image.tmdb.org/t/p/w154/f.jpg 154w, https://image.tmdb.org/t/p/w342/f.jpg 342w, https://image.tmdb.org/t/p/w500/f.jpg 500w, https://image.tmdb.org/t/p/w780/f.jpg 780w",
    );
    // The full-width hero adds the original, for wide screens.
    expect(heroSrcSet("/f.jpg")).toBe(`${posterSrcSet("/f.jpg")}, https://image.tmdb.org/t/p/original/f.jpg 2000w`);
  });
});

describe("watch providers", () => {
  const raw = {
    id: 101,
    results: {
      US: {
        link: "https://www.themoviedb.org/tv/101-the-night-ferry/watch?locale=US",
        flatrate: [
          { provider_id: 15, provider_name: "Hulu", logo_path: "/hulu.png", display_priority: 4 },
          { provider_id: 8, provider_name: "Netflix", logo_path: "/netflix.png", display_priority: 1 },
        ],
        ads: [{ provider_id: 8, provider_name: "Netflix", logo_path: "/netflix.png", display_priority: 1 }],
        free: [{ provider_id: 73, provider_name: "Tubi TV", logo_path: null, display_priority: 9 }],
        rent: [{ provider_id: 2, provider_name: "Apple TV Store", logo_path: "/apple.png", display_priority: 3 }, { provider_name: "No id" }],
      },
      GB: { link: "javascript:alert(1)", buy: [{ provider_id: 10, provider_name: "Amazon Video", logo_path: "/amazon.png" }] },
    },
  };

  it("groups one region into stream, rent, and buy, in TMDB's display order", () => {
    const us = providersForRegion(raw, "US");
    expect(us.stream.map((p) => p.name)).toEqual(["Netflix", "Hulu", "Tubi TV"]);
    expect(us.rent).toEqual([{ id: 2, name: "Apple TV Store", logo: "/apple.png" }]);
    expect(us.buy).toEqual([]);
    expect(us.link).toMatch(/^https:\/\/www\.themoviedb\.org\//);
  });

  it("counts free and ad-supported as streaming, once per service", () => {
    expect(providersForRegion(raw, "US").stream.filter((p) => p.id === 8)).toHaveLength(1);
  });

  it("has nothing for a region TMDB doesn't list, and drops links that aren't https", () => {
    expect(providersForRegion(raw, "FR")).toEqual({ stream: [], rent: [], buy: [], link: null });
    expect(providersForRegion(raw, "GB")).toMatchObject({ link: null, buy: [{ id: 10, name: "Amazon Video" }] });
    expect(providersForRegion({}, "US").stream).toEqual([]);
  });
});

describe("streaming services in a region (P1)", () => {
  it("merges movie and TV lists, keeps only the region's services, in its order", () => {
    const movie = {
      results: [
        { provider_id: 8, provider_name: "Netflix", logo_path: "/n.png", display_priorities: { US: 2, GB: 1 } },
        { provider_id: 15, provider_name: "Hulu", logo_path: "/h.png", display_priorities: { US: 1 } },
        { provider_id: 99, provider_name: "Elsewhere", logo_path: null, display_priorities: { GB: 3 } },
      ],
    };
    const tv = { results: [{ provider_id: 8, provider_name: "Netflix", logo_path: "/n.png", display_priorities: { US: 2 } }, { provider_id: "x" }] };
    expect(regionProviders("US", movie, tv)).toEqual([
      { id: 15, name: "Hulu", logo: "/h.png" },
      { id: 8, name: "Netflix", logo: "/n.png" },
    ]);
    expect(regionProviders("US", {}, { results: null })).toEqual([]);
  });
});

describe("cast and outside ids (F16.12)", () => {
  it("keeps a film's top 10 billed actors in order, with a photo when there is one", () => {
    const cast = Array.from({ length: 12 }, (_, i) => ({
      id: 900 + i,
      name: ["Priya", "Jonah", "Tess", "Mo", "Luis", "Bea"][i % 6] + ` ${i}`,
      character: `Role ${i}`,
      order: 11 - i,
      profile_path: i === 11 ? null : `/p${i}.jpg`,
    }));
    const extras = detailsToExtras("movie", { id: 505, credits: { cast }, external_ids: { imdb_id: "tt0123456", wikidata_id: "Q42" } });
    expect(extras.cast).toHaveLength(10);
    expect(extras.cast[0]).toEqual({ id: 911, name: "Bea 11", character: "Role 11", profile_path: null });
    expect(extras.cast[1].profile_path).toBe("/p10.jpg");
    expect(extras.imdb_id).toBe("tt0123456");
    expect(extras.wikidata_id).toBe("Q42");
  });

  it("uses a show's series regulars with the role they played most", () => {
    const extras = detailsToExtras("tv", {
      id: 101,
      aggregate_credits: {
        cast: [
          { id: 1, name: "Tess", order: 0, roles: [{ character: "Guest", episode_count: 1 }, { character: "Captain Vale", episode_count: 20 }] },
          { id: 1, name: "Tess", order: 1, roles: [] },
          { id: 2, name: "Mo", order: 2, adult: true },
          { id: 3, name: "", order: 3 },
        ],
      },
    });
    expect(extras.cast).toEqual([{ id: 1, name: "Tess", character: "Captain Vale", profile_path: null }]);
  });

  it("drops ids that don't look right, and copes with no credits", () => {
    const extras = detailsToExtras("movie", { id: 1, external_ids: { imdb_id: "nope", wikidata_id: "42" } });
    expect(extras).toEqual({ cast: [], imdb_id: null, wikidata_id: null });
  });

  it("reads a stored cast back, and treats a missing one as not fetched", () => {
    expect(castFromRow(null)).toBeNull();
    expect(castFromRow([{ id: 1, name: "Luis", character: null, profile_path: "/l.jpg" }, { id: 0, name: "x" }])).toEqual([
      { id: 1, name: "Luis", character: null, profile_path: "/l.jpg" },
    ]);
  });

  it("builds headshot URLs from TMDB's profile sizes", () => {
    expect(headshotSrc("/l.jpg")).toBe("https://image.tmdb.org/t/p/w185/l.jpg");
    expect(headshotSrcSet("/l.jpg")).toContain("h632/l.jpg 421w");
  });
});
