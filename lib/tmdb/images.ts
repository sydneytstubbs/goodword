// TMDB poster URLs (PRD 9.1, DESIGN-SYSTEM.md 9). The base is the
// `images.secure_base_url` from TMDB's /configuration, which has been stable
// for years; it's kept here so no request waits on fetching it.
export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/";

export type PosterWidth = 154 | 342 | 500 | 780;

const WIDTHS: PosterWidth[] = [154, 342, 500, 780];

export function posterSrc(path: string, width: PosterWidth = 342): string {
  return `${TMDB_IMAGE_BASE}w${width}${path}`;
}

/** All four variants: w154 for rows, w342 for grid cards, w500 for detail, w780 for Home on 3x phones. */
export function posterSrcSet(path: string): string {
  return WIDTHS.map((w) => `${posterSrc(path, w)} ${w}w`).join(", ");
}

/** The title page's full-width poster (DS 4.2.1 `hero`): the four sizes plus TMDB's original (about 2000px wide), so it stays sharp on wide screens. */
export function heroSrcSet(path: string): string {
  return `${posterSrcSet(path)}, ${TMDB_IMAGE_BASE}original${path} 2000w`;
}

/** Provider logos are square; w92 covers 32px at 2x and 3x (DS 9). */
export function logoSrc(path: string): string {
  return `${TMDB_IMAGE_BASE}w92${path}`;
}
