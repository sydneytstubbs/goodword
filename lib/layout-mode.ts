// View modes (DS 4.1.25, PRD v1.15.0): how a scrolling set of titles is laid
// out. In the URL as ?layout=; the surface's default is left out.

export const LAYOUT_MODES = ["grid", "cards", "single"] as const;
export type LayoutMode = (typeof LAYOUT_MODES)[number];

export function parseLayout(value: string | null | undefined): LayoutMode | null {
  return LAYOUT_MODES.includes(value as LayoutMode) ? (value as LayoutMode) : null;
}

/** Grid: posters only, 3 across on phones. Cards: two across with words. Single: one per row. */
export const LAYOUT_LIST_CLASS: Record<LayoutMode, string> = {
  grid: "grid grid-cols-3 gap-1 md:grid-cols-4 lg:grid-cols-5",
  cards: "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4",
  single: "mx-auto grid w-full max-w-reading grid-cols-1 gap-y-10",
};
