"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { TitleSearch, type SearchAnnotations } from "@/components/domain/title-search";
import type { MyGoodWord, Person, Title } from "@/components/domain/types";
import NextLink from "next/link";
import { Icon } from "@/components/icon";
import { addHref } from "@/lib/add/paths";
import { useRecentSearches } from "@/lib/add/storage";
import { t } from "@/lib/messages";
import { useAdd } from "../add-provider";
import { useGoodWords } from "../good-words";

// Add's search (PRD F3, DS 4.2.4): titles from the app's own search route
// (TMDB only ever server-side), marked "In your Recs" or with friends who
// vouched, so nobody adds a title twice. A list to add in bulk goes to Add
// recs (F15).

type ServerAnnotations = { mine: Record<string, MyGoodWord>; friends: Record<string, Person[]> };

export function AddSearch() {
  const router = useRouter();
  const { finish } = useAdd();
  const { overlays, mineFor } = useGoodWords();
  const [recent, setRecent] = useRecentSearches();
  const [annotations, setAnnotations] = useState<ServerAnnotations>({ mine: {}, friends: {} });

  const search = useCallback(async (query: string, signal: AbortSignal): Promise<Title[]> => {
    const res = await fetch(`/api/titles/search?q=${encodeURIComponent(query)}`, { signal });
    if (!res.ok) throw new Error(`Search failed: ${res.status}`);
    const data = (await res.json()) as { results: Title[]; annotations?: ServerAnnotations };
    const found = data.annotations;
    if (found) setAnnotations((a) => ({ mine: { ...a.mine, ...found.mine }, friends: { ...a.friends, ...found.friends } }));
    return data.results;
  }, []);

  // Titles in your Recs, counting changes not yet saved.
  const candidates = new Set([...Object.keys(annotations.mine), ...overlays.map((o) => o.title.id)]);
  const searchAnnotations: SearchAnnotations = {
    onYourList: [...candidates].filter((id) => mineFor(id, annotations.mine[id] ?? null) !== null),
    friends: annotations.friends,
  };

  return (
    <div className="flex flex-col gap-8">
      <TitleSearch
        search={search}
        onSelect={(title) => router.push(addHref(title))}
        onClose={finish}
        annotations={searchAnnotations}
        recent={recent}
        onRecentChange={setRecent}
        autoFocus
      />
      {/* Add recs, for a whole list at once (PRD F15, DS 5.4, v3.17.0): what it takes, said plainly. */}
      <NextLink
        href="/you/import"
        className="flex items-start gap-3 rounded-card border border-subtle bg-surface-raised p-4 transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed"
      >
        <Icon name="screenshots" size={24} className="mt-0.5 shrink-0 text-action-text" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-body-strong text-default">{t("importRecs.fromAdd")}</span>
          <span className="text-caption text-muted">{t("importRecs.fromAddBody")}</span>
        </span>
        <Icon name="forward" size={20} className="mt-0.5 shrink-0 text-muted" />
      </NextLink>
    </div>
  );
}
