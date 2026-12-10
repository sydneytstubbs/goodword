import { useMemo, useSyncExternalStore } from "react";

// What Add remembers on this device (PRD F3, DS 5.4): recent searches, and a
// note you typed but didn't save, for the session. Storage can be missing
// (private browsing) or full; then Add just doesn't remember.

const RECENT_KEY = "gw:recent-searches";
const RECENT_CHANGED = "gw:recent-searches-changed";
const DRAFT_KEY = "gw:draft:";
const MAX_RECENT = 5;

function parseRecent(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((q): q is string => typeof q === "string").slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function writeRecent(recent: string[]) {
  try {
    if (recent.length === 0) localStorage.removeItem(RECENT_KEY);
    else localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
  } catch {
    // Not remembered.
  }
  window.dispatchEvent(new Event(RECENT_CHANGED));
}

function subscribeRecent(onChange: () => void) {
  window.addEventListener(RECENT_CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(RECENT_CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function recentSnapshot(): string {
  try {
    return localStorage.getItem(RECENT_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * Recent searches, newest first, and a setter that keeps them on this device.
 * A store, so the page reads them after hydration without a mismatch.
 */
export function useRecentSearches(): [string[], (next: string[]) => void] {
  const raw = useSyncExternalStore(subscribeRecent, recentSnapshot, () => "");
  const recent = useMemo(() => parseRecent(raw), [raw]);
  return [recent, writeRecent];
}

export function readDraft(titleId: string): string | null {
  try {
    return sessionStorage.getItem(DRAFT_KEY + titleId);
  } catch {
    return null;
  }
}

export function writeDraft(titleId: string, note: string) {
  try {
    if (note) sessionStorage.setItem(DRAFT_KEY + titleId, note);
    else sessionStorage.removeItem(DRAFT_KEY + titleId);
  } catch {
    // The draft lasts as long as the page.
  }
}
