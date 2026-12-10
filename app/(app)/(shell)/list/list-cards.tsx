"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FilterBar, type FilterChange } from "@/components/domain/filter-bar";
import { PosterMenu } from "@/components/domain/poster-menu";
import { RecCardGrid } from "@/components/domain/rec-card";
import type { Group, Service, ListCard } from "@/components/domain/types";
import { groupsEnabled } from "@/lib/flags";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { IconButton } from "@/components/ui/icon-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Milestone } from "@/components/ui/milestone";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import {
  article,
  clearFilters,
  filterList,
  filtersToQuery,
  genreCounts,
  hasViewerCards,
  noResultsSubject,
  PAGE_SIZE,
  parseFilters,
  peopleCounts,
  serviceCounts,
  type Filters,
} from "@/lib/good-words/filters";
import { applyOverlays, type ListScope } from "@/lib/good-words/list";
import { t } from "@/lib/messages";
import { useAdd } from "../add-provider";
import { useGoodWords } from "../good-words";
import { useWantToWatch } from "../want-to-watch";

// A list's cards (PRD F5, DS 4.2.2, 5.6): the filter bar, then a grid of 2,
// 3, then 4 columns (DS 8.1), with the viewer's pending changes applied. A
// card the viewer just put in slides in at the top. Filters and sort live in
// the URL (PRD 6.3), so they survive refresh and Back; the whole list is
// loaded, so filtering is instant and works offline. Cards show 24 at a
// time, with infinite scroll, a Load more fallback, and an end footer.

const GRID = "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4";
// Posters only (My Recs, Want to watch): they sit close, like a photo grid (DS 5.6).
const POSTER_GRID = "grid grid-cols-2 gap-x-2 gap-y-4 md:grid-cols-3 lg:grid-cols-4";

/** Which list: a group's, yours, or your private Want to watch (PRD F17). */
export type ListCardsScope = ListScope | { kind: "wantToWatch" };

// Pages shown per list and filter, kept for the session, so Back from a
// title returns to the same place (DS 5.1). Read only after the first
// hydration, so the server's first page always matches.
let hydrated = false;
const pagesKey = (key: string) => `list-pages:${key}`;

function restoredPages(key: string): number {
  if (!hydrated) return 1;
  try {
    return Math.max(1, Number(sessionStorage.getItem(pagesKey(key))) || 1);
  } catch {
    return 1;
  }
}

/** Shows the next page when the end of the grid comes near. */
function useInfiniteScroll(onMore: (() => void) | null) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !onMore) return;
    const observer = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && onMore(), {
      rootMargin: "600px 0px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [onMore]);
  return ref;
}

/** Whether the filter bar is stuck under the top of the screen (its hairline shows). */
export function useStuck() {
  const ref = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, stuck };
}

/**
 * My Recs: the groups a card is shared into, for its chips. With the groups
 * flag off (PRD F16.7) there are no chips, and a good word that's in a group
 * shows nothing rather than "Only you", so it never understates who sees it.
 */
function sharedLists(card: ListCard, groupOf: Map<string, Group>): Group[] | undefined {
  const ids = card.groupIds ?? [];
  if (!groupsEnabled) return ids.length > 0 && !card.friends ? undefined : [];
  return ids.flatMap((id) => {
    const group = groupOf.get(id);
    return group ? [group] : [];
  });
}

export function ListCards({
  cards: serverCards,
  services,
  scope,
  empty,
  after,
  layout = "cards",
}: {
  cards: ListCard[];
  /** Streaming services on the list in the viewer's region. */
  services: Service[];
  scope: ListCardsScope;
  /** The empty state, when there's nothing on the list. */
  empty: ReactNode;
  /** Below the cards: the first-good-word prompt. */
  after?: ReactNode;
  /** posters: the poster grid of My Recs and Want to watch. */
  layout?: "cards" | "posters";
}) {
  const posters = layout === "posters";
  const wantToWatch = scope.kind === "wantToWatch";
  const { overlays, viewer, groups, myServices, friends, takeBack } = useGoodWords();
  const { has, set: setWantToWatch } = useWantToWatch();
  const { addLink, editGoodWord } = useAdd();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => ({ ...parseFilters(searchParams), myServices, viewerId: viewer.id }), [searchParams, myServices, viewer.id]);
  const query = filtersToQuery(filters);
  const key = `${pathname}${query}`;

  // Want to watch follows your changes at once; good words follow theirs (DS 5.10).
  const cards = scope.kind === "wantToWatch" ? serverCards.filter((c) => has(c.title)) : applyOverlays(serverCards, overlays, scope, viewer);
  const { cards: shown, unknownLength } = filterList(cards, filters);
  const onServer = new Set(serverCards.map((c) => c.title.id));
  const groupOf = new Map(groups.map((g) => [g.id, { id: g.id, name: g.name }]));

  const [paging, setPaging] = useState(() => ({ key, pages: restoredPages(key) }));
  let pages = paging.pages;
  if (paging.key !== key) {
    // Filters changed: back to the first page.
    pages = 1;
    setPaging({ key, pages });
  }
  useEffect(() => {
    hydrated = true;
    try {
      sessionStorage.setItem(pagesKey(paging.key), String(paging.pages));
    } catch {
      // Private mode: pages just aren't remembered.
    }
  }, [paging]);

  const visible = shown.slice(0, pages * PAGE_SIZE);
  const hasMore = visible.length < shown.length;
  const [loadMore] = useState(() => () => setPaging((p) => ({ ...p, pages: p.pages + 1 })));
  const sentinel = useInfiniteScroll(hasMore ? loadMore : null);
  const { ref: stuckRef, stuck } = useStuck();

  const onChange: FilterChange = (next, history) => {
    const url = `${pathname}${filtersToQuery(next)}`;
    if (history === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  };

  if (cards.length === 0) {
    return (
      <>
        <ListMilestone />
        {empty}
      </>
    );
  }

  const resultLabel = wantToWatch ? t("wantToWatch.count", { count: shown.length }) : t("list.goodWords", { count: shown.length });
  const results =
    shown.length === 0 ? (
      <NoResults
        filters={filters}
        services={services}
        title={wantToWatch ? t("wantToWatch.noResults") : scope.kind === "mine" ? t("filters.noResultsMine") : undefined}
        unknownLength={unknownLength}
        onClear={() => onChange(clearFilters(filters), "replace")}
      />
    ) : (
      <section aria-label={resultLabel} className="flex flex-col gap-10">
        <ul className={posters ? POSTER_GRID : GRID}>
          {visible.map((card, i) => (
            <li key={card.title.id} className={onServer.has(card.title.id) ? undefined : "motion-ok:animate-card-in"}>
              <RecCardGrid
                title={card.title}
                goodWords={card.goodWords}
                viewerId={viewer.id}
                href={`/title/${card.title.type}/${card.title.tmdbId}${scope.kind === "group" ? `?group=${scope.groupId}` : ""}`}
                variant={posters ? "poster" : "card"}
                isNew={card.isNew}
                commentCount={card.comments?.count}
                unseenComments={card.comments?.unseen}
                eager={i < 4}
                lists={scope.kind === "mine" ? sharedLists(card, groupOf) : undefined}
                friends={scope.kind === "mine" && card.friends}
                // Your good word's options, and Remove from My Recs (PRD F5.3, v1.11.0).
                overlay={
                  scope.kind === "mine" && (
                    <PosterMenu
                      titleName={card.title.name}
                      items={[
                        { label: t("vouch.editNote"), icon: "edit", onSelect: () => editGoodWord(card.title, "note") },
                        {
                          label: friends !== null ? t("vouch.changeAudience") : t("vouch.changeGroups"),
                          icon: "group",
                          onSelect: () => editGoodWord(card.title, "audience"),
                        },
                        { label: t("vouch.removeFromRecs"), icon: "remove", onSelect: () => takeBack(card.title), destructive: true },
                      ]}
                    />
                  )
                }
              />
              {wantToWatch && (
                <div className="mt-1 flex items-center justify-between">
                  {/* Watched it? Make it a good word; putting it in takes it off (F17). */}
                  <ButtonLink {...addLink({ title: card.title, entryPoint: "want_to_watch" })} variant="ghost" size="sm" icon="add" className="-ms-1">
                    {t("vouch.recommend")}
                    <span className="sr-only">, {card.title.name}</span>
                  </ButtonLink>
                  {/* Off the list at once, with Undo in the toast (F17, v1.11.0). */}
                  <IconButton
                    icon="remove"
                    tone="muted"
                    label={t("wantToWatch.removeLabel", { title: card.title.name })}
                    onClick={() => setWantToWatch(card.title, false)}
                    className="-me-2"
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
        {after}
        {hasMore ? (
          <div ref={sentinel} className="flex justify-center">
            <Button variant="secondary" onClick={loadMore}>
              {t("list.loadMore")}
            </Button>
          </div>
        ) : (
          <p className="text-center text-caption text-muted">{t("list.end")}</p>
        )}
      </section>
    );

  return (
    <>
      <ListMilestone />
      <div ref={stuckRef} aria-hidden="true" className="-mb-8 h-px" />
      <FilterBar
        filters={filters}
        stuck={stuck}
        sortable={!wantToWatch}
        resultLabel={resultLabel}
        onChange={onChange}
        options={{
          services: serviceCounts(cards, services, filters),
          genres: genreCounts(cards, filters),
          people: peopleCounts(cards, filters),
          hasMyServices: myServices.length > 0,
          // My Recs is only yours, so there's nothing of yours to leave out.
          canHideMine: scope.kind !== "mine" && hasViewerCards(cards, viewer.id),
          // My Recs' group filter, only with the groups flag on (PRD F16.7).
          ...(scope.kind === "mine" && groupsEnabled ? { groups: groups.map(({ id, name }) => ({ id, name })) } : {}),
        }}
      />
      {results}
    </>
  );
}

export function NoResults({
  filters,
  services,
  title: fixedTitle,
  unknownLength,
  onClear,
}: {
  filters: Filters;
  services: Service[];
  /** In place of the title naming what was filtered for: My Recs and Want to watch say it their own way. */
  title?: string;
  unknownLength: number;
  onClear: () => void;
}) {
  const subject = noResultsSubject(filters, (id) => services.find((s) => s.id === id)?.name, {
    movie: t("filters.movie"),
    tv: t("filters.show"),
    anythingOn: (names) => t("filters.anythingOn", { services: names }),
    a: (noun) => t(article(noun) === "an" ? "filters.anNoun" : "filters.aNoun", { noun }),
  });
  const title =
    fixedTitle ??
    (subject
      ? t("filters.noResults", { subject })
      : t("filters.noResultsAny"));
  return (
    <EmptyState
      headingLevel={2}
      title={title}
      body={unknownLength > 0 ? t("filters.unknownLength") : t("filters.noResultsBody")}
      action={
        <Button variant="secondary" size="lg" onClick={onClear}>
          {t("filters.clearFilters")}
        </Button>
      }
    />
  );
}

export function ListMilestone({ className }: { className?: string }) {
  const { milestone, dismissMilestone } = useGoodWords();
  if (!milestone) return null;
  return (
    <Milestone
      className={className}
      line={t(milestone === "first" ? "milestone.firstLine" : "milestone.tenthLine")}
      body={t(milestone === "first" ? "milestone.firstBody" : "milestone.tenthBody")}
      onDismiss={dismissMilestone}
    />
  );
}

/** Six skeleton cards in the grid's exact shape (PRD F5.7, DS 4.1.17). */
export function ListSkeleton() {
  return (
    <SkeletonRegion label={t("list.loading")}>
      <div className={GRID}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex flex-col gap-2.5">
            <Skeleton className="aspect-2/3 w-full rounded-poster" />
            <Skeleton className="h-4 w-3/4 rounded-control" />
            <Skeleton className="h-3 w-1/3 rounded-control" />
            <Skeleton className="h-6 w-1/2 rounded-pill" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}
