import type { Provider, WatchProviders } from "@/lib/tmdb/normalize";

// Where to watch, major services first (DS 5.7, v3.16.0). TMDB lists dozens
// of providers for a popular title, most of them small services, ad tiers,
// and channels sold through another store. The title page leads with the big
// ones by their plain names; the rest wait behind "See more streaming services".

/** "Disney+" and "Disney Plus" are one name. */
const nameKey = (name: string) => name.toLowerCase().replace(/\+/g, " plus").replace(/\s+/g, " ").trim();

/** TMDB's names for the big services, matched whole, so ad tiers and channels aren't. */
const MAJOR = new Set(
  [
    // Streaming
    "Netflix",
    "Hulu",
    "Disney Plus",
    "Max",
    "HBO Max",
    "Amazon Prime Video",
    "Prime Video",
    "Apple TV Plus",
    "Peacock",
    "Peacock Premium",
    "Peacock Premium Plus",
    "Paramount Plus",
    "Paramount Plus Premium",
    "Paramount Plus with Showtime",
    // Rent and buy
    "Apple TV",
    "Apple TV Store",
    "Amazon Video",
    "Google Play Movies",
    "YouTube",
    "Fandango At Home",
    "Vudu",
  ].map(nameKey),
);

/** A big service under its own name, not an ad tier or a channel sold through another store. */
export function isMajorService(provider: Provider): boolean {
  return MAJOR.has(nameKey(provider.name));
}

export type SplitProviders = { major: WatchProviders; more: WatchProviders; hasMore: boolean };

/** The major services, and the rest. With no major service at all, everything is major, so nothing is hidden. */
export function splitProviders(providers: WatchProviders): SplitProviders {
  const pick = (keep: (p: Provider) => boolean) => ({
    stream: providers.stream.filter(keep),
    rent: providers.rent.filter(keep),
    buy: providers.buy.filter(keep),
    link: providers.link,
  });
  const major = pick(isMajorService);
  const anyMajor = major.stream.length + major.rent.length + major.buy.length > 0;
  if (!anyMajor) return { major: providers, more: pick(() => false), hasMore: false };
  const more = pick((p) => !isMajorService(p));
  return { major, more, hasMore: more.stream.length + more.rent.length + more.buy.length > 0 };
}
