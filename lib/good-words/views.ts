// My Recs and Want to watch share one page (PRD F5.3, F17): which one shows
// is in the URL (`?view=`), and the last one picked is remembered in a
// cookie for the next visit.

export type ListView = "recs" | "want-to-watch";

export const VIEW_COOKIE = "list-view";

export function parseView(value: string | null | undefined): ListView | null {
  return value === "recs" || value === "want-to-watch" ? value : null;
}

export function rememberView(view: ListView) {
  document.cookie = `${VIEW_COOKIE}=${view}; path=/you; max-age=31536000; samesite=lax`;
}
