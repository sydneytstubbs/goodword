import { describe, expect, it } from "vitest";
import { isMajorService, splitProviders } from "./major-services";

const p = (id: number, name: string) => ({ id, name, logo: null });

describe("where to watch, major services first (DS 5.7, v3.16.0)", () => {
  it("knows the big services by TMDB's names, and not their ad tiers or channels", () => {
    expect(isMajorService(p(8, "Netflix"))).toBe(true);
    expect(isMajorService(p(337, "Disney+"))).toBe(true);
    expect(isMajorService(p(386, "Peacock Premium"))).toBe(true);
    expect(isMajorService(p(1796, "Netflix Standard with Ads"))).toBe(false);
    expect(isMajorService(p(1825, "HBO Max Amazon Channel"))).toBe(false);
    expect(isMajorService(p(300, "Pluto TV"))).toBe(false);
  });

  it("puts the rest behind See more, in their own groups", () => {
    const split = splitProviders({ stream: [p(8, "Netflix"), p(300, "Pluto TV")], rent: [p(2, "Apple TV"), p(7, "Fandango At Home")], buy: [p(9, "Spectrum On Demand")], link: "x" });
    expect(split.major.stream.map((s) => s.name)).toEqual(["Netflix"]);
    expect(split.major.rent.map((s) => s.name)).toEqual(["Apple TV", "Fandango At Home"]);
    expect(split.major.buy).toEqual([]);
    expect(split.more.stream.map((s) => s.name)).toEqual(["Pluto TV"]);
    expect(split.more.buy.map((s) => s.name)).toEqual(["Spectrum On Demand"]);
    expect(split.hasMore).toBe(true);
  });

  it("hides nothing when no major service has it", () => {
    const providers = { stream: [p(300, "Pluto TV")], rent: [], buy: [], link: null };
    const split = splitProviders(providers);
    expect(split.major).toEqual(providers);
    expect(split.hasMore).toBe(false);
  });
});
