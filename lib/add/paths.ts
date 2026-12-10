import type { TitleType } from "@/components/domain/types";

// Add's pages (PRD F4, v1.10.0): `/add` searches, and `/add/[type]/[tmdbId]`
// is your good word for one title.

/** The Add page, or one title's page with an optional section to land on. */
export function addHref(title?: { type: TitleType; tmdbId?: number }, section?: "note" | "audience"): string {
  if (!title?.tmdbId) return "/add";
  return `/add/${title.type}/${title.tmdbId}${section ? `#${section}` : ""}`;
}

export function isAddPath(pathname: string): boolean {
  return pathname === "/add" || pathname.startsWith("/add/");
}
