"use client";

import { useEffect, useState } from "react";
import type { MyGoodWord, Title } from "@/components/domain/types";

// Home search's fallback (PRD F16.3, v1.17.0): when no friend has
// recommended a match, the movie database, through the app's own search
// route (TMDB only ever server-side). Waits for a pause in typing.

const PAUSE_MS = 350;
const MAX_RESULTS = 5;

export type DatabaseSearch =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "error" }
  | { state: "done"; query: string; titles: Title[]; mine: Record<string, MyGoodWord> };

export function useDatabaseSearch(query: string, enabled: boolean): DatabaseSearch {
  const [result, setResult] = useState<DatabaseSearch>({ state: "idle" });
  const trimmed = query.trim();
  const active = enabled && trimmed.length >= 2;
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setResult({ state: "loading" });
      try {
        const res = await fetch(`/api/titles/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`Search failed: ${res.status}`);
        const data = (await res.json()) as { results: Title[]; annotations?: { mine: Record<string, MyGoodWord> } };
        setResult({ state: "done", query: trimmed, titles: data.results.slice(0, MAX_RESULTS), mine: data.annotations?.mine ?? {} });
      } catch {
        if (!controller.signal.aborted) setResult({ state: "error" });
      }
    }, PAUSE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [active, trimmed]);
  return active ? result : { state: "idle" };
}
