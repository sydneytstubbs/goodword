import type { MouseEvent } from "react";

/**
 * Back returns to wherever you came from (PRD 6.2). With no history (a fresh
 * tab, an email link), the click falls through to the link's own href.
 */
export function backIfHistory(e: MouseEvent, back: () => void): void {
  if (window.history.length > 1) {
    e.preventDefault();
    back();
  }
}
