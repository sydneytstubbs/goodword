import { describe, expect, it } from "vitest";
import { addHref, isAddPath } from "./paths";

describe("Add's pages (PRD F4, v1.10.0)", () => {
  it("is search without a title, and the title's own page with one", () => {
    expect(addHref()).toBe("/add");
    expect(addHref({ type: "tv", tmdbId: 101 })).toBe("/add/tv/101");
    expect(addHref({ type: "movie", tmdbId: 102 }, "audience")).toBe("/add/movie/102#audience");
  });

  it("falls back to search for a title without a TMDB id", () => {
    expect(addHref({ type: "movie" })).toBe("/add");
  });

  it("knows its own paths, and only those", () => {
    expect(isAddPath("/add")).toBe(true);
    expect(isAddPath("/add/tv/101")).toBe(true);
    expect(isAddPath("/additional")).toBe(false);
    expect(isAddPath("/home")).toBe(false);
  });
});
