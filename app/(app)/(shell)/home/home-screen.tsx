"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FilterBar, type FilterChange } from "@/components/domain/filter-bar";
import { FriendLinkCard } from "@/components/domain/friend-link-card";
import { ImportRollupLine, RecCardGrid, RecCardHome } from "@/components/domain/rec-card";
import { cn } from "@/lib/cn";
import { LAYOUT_LIST_CLASS, type LayoutMode } from "@/lib/layout-mode";
import type { Group, ListCard, MyGoodWord, Service } from "@/components/domain/types";
import { ShareTitleButton } from "@/components/domain/share-title-button";
import { VouchButton } from "@/components/domain/vouch-button";
import type { SwitcherGroup } from "@/components/domain/group-switcher";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { conversationHref as groupConversationHref, wordConversationHref } from "@/lib/conversations/paths";
import { track } from "@/lib/events/client";
import { groupsEnabled } from "@/lib/flags";
import {
  clearFilters,
  filterList,
  filtersToQuery,
  genreCounts,
  hasViewerCards,
  isFiltered,
  PAGE_SIZE,
  parseFilters,
  peopleCounts,
  serviceCounts,
} from "@/lib/good-words/filters";
import type { ImportRollup } from "@/lib/good-words/queries";
import { applyOverlays } from "@/lib/good-words/list";
import { t } from "@/lib/messages";
import { useAdd } from "../add-provider";
import { useGoodWords } from "../good-words";
import { WantToWatchButton } from "../want-to-watch";
import { ListBar } from "../list/list-bar";
import { ListMilestone, NoResults } from "../list/list-cards";
import { LiveList } from "../list/live-list";
import { searchHome } from "@/lib/home/search";
import type { Person } from "@/components/domain/types";
import { DatabaseResults, DatabaseResultsSkeleton, FriendResults, HomeSearchField } from "@/components/domain/home-search";
import { useDatabaseSearch } from "./use-database-search";

// Home (PRD F16.3, DS 5.19): what your friends are vouching for, one card
// per title, newest first. Cards new since your last visit come first, then
// the 24 most recent earlier cards, always, so Home keeps what's been said.
// More load 24 at a time, only on a tap, so Home ends. Import roll-up lines
// sit between cards at their time. The order never changes under you: new
// good words wait behind the live pill.

const VIEW_AFTER_MS = 10_000;

// Earlier pages shown (the first is always open, PRD v1.6.0), kept for the
// session so Back from a title returns to the same place (DS 5.1). Filters
// don't close them. Read only after the first hydration, so the server's
// render always matches.
let hydrated = false;
const PAGES_KEY = "home-pages";

function restoredPages(): number {
  if (!hydrated) return 1;
  try {
    return Math.max(1, Number(sessionStorage.getItem(PAGES_KEY)) || 1);
  } catch {
    return 1;
  }
}

/** Marks Home viewed after 10 seconds, or when you leave it (PRD F16.3, as F5.5). */
function useMarkHomeViewed() {
  useEffect(() => {
    let done = false;
    const mark = () => {
      if (done) return;
      done = true;
      fetch("/api/home/viewed", { method: "POST", keepalive: true }).catch(() => {
        // Offline: Home is marked next time.
      });
    };
    const onHidden = () => document.visibilityState === "hidden" && mark();
    const timer = window.setTimeout(mark, VIEW_AFTER_MS);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", mark);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", mark);
      mark();
    };
  }, []);
}

/** home_caught_up (PRD 11.2): once you've scrolled past what's new, sent on leaving with the pages tapped. */
function useCaughtUpEvent(newCount: number, pages: number) {
  const ref = useRef<HTMLDivElement>(null);
  const state = useRef({ seen: false, newCount, pages });
  useEffect(() => {
    state.current.newCount = newCount;
    state.current.pages = pages;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) state.current.seen = true;
    });
    observer.observe(el);
    let sent = false;
    const send = () => {
      if (sent || !state.current.seen) return;
      sent = true;
      // Pages loaded on a tap; the first earlier page is always shown.
      track("home_caught_up", { new_count: state.current.newCount, earlier_loaded: Math.max(0, state.current.pages - 1) });
    };
    window.addEventListener("pagehide", send);
    return () => {
      observer.disconnect();
      window.removeEventListener("pagehide", send);
      send();
    };
  }, []);
  return ref;
}

type Item = { kind: "card"; card: ListCard; at: number } | { kind: "rollup"; rollup: ImportRollup; at: number };

const cardTime = (card: ListCard) => (card.latestAt ?? card.goodWords[0]?.at ?? new Date(0)).getTime();

/** Cards in their order, with roll-up lines slotted in at their time. */
function interleave(cards: ListCard[], rollups: ImportRollup[]): Item[] {
  const items: Item[] = cards.map((card) => ({ kind: "card", card, at: cardTime(card) }));
  for (const rollup of rollups) {
    const at = new Date(rollup.at).getTime();
    const i = items.findIndex((item) => item.at < at);
    items.splice(i === -1 ? items.length : i, 0, { kind: "rollup", rollup, at });
  }
  return items;
}

/** One Home card with its own actions (DS 4.2.2 home, v3.9.0). */
function HomeCard({ card, serverMine, group, eager }: { card: ListCard; serverMine: MyGoodWord | null; group?: Group; eager?: boolean }) {
  const { viewer, friends, mineFor, takeBack } = useGoodWords();
  const { openAdd, editGoodWord } = useAdd();
  const { title } = card;
  const mine = mineFor(title.id, serverMine);
  const titleHref = `/title/${title.type}/${title.tmdbId}`;
  // The conversation the newest comment is in, or the newest good word's (PRD F16.5).
  const conversation = card.conversation;
  const vouchButton = (
    <VouchButton
      vouched={mine !== null}
      round
      tag={mine !== null}
      titleName={title.name}
      onPut={() => openAdd({ title, entryPoint: "home_card" })}
      onEditNote={() => editGoodWord(title, "note")}
      onChangeGroups={() => editGoodWord(title, "audience")}
      onTakeBack={() => mine && takeBack(title, mine)}
      withFriends={friends !== null}
    />
  );
  const hrefFor = (compose: boolean) =>
    !conversation
      ? `${titleHref}/conversation`
      : conversation.kind === "word"
        ? wordConversationHref(title, conversation.goodWordId, { compose })
        : groupConversationHref(title, conversation.groupId, { compose });
  return (
    <RecCardHome
      card={card}
      viewer={viewer}
      href={titleHref}
      conversationHref={hrefFor(false)}
      composeHref={hrefFor(true)}
      group={group}
      eager={eager}
      vouchButton={mine === null && vouchButton}
      // Once you've recommended it, Your good word sits on the poster (v3.20.0).
      yoursTag={mine !== null && vouchButton}
      // Hidden once you've recommended it (PRD F17).
      wantToWatchButton={mine === null && <WantToWatchButton title={title} look="card" />}
      shareButton={<ShareTitleButton title={title} />}
    />
  );
}

export function HomeScreen({
  groups,
  cards: serverCards,
  services,
  rollups,
  mine: serverMine,
  friendIds,
  friends,
  link,
  hasPeople,
}: {
  groups: SwitcherGroup[];
  cards: ListCard[];
  services: Service[];
  rollups: ImportRollup[];
  /** Your own good words on these titles, by title id. */
  mine: Record<string, MyGoodWord>;
  friendIds: string[];
  /** Your friends by name, for search (v1.16.0). */
  friends: Person[];
  /** Your friend link, for the empty states. */
  link: string | null;
  /** You have a friend or a group. */
  hasPeople: boolean;
}) {
  const { overlays, viewer, groups: myGroups, myServices } = useGoodWords();
  const { addLink, openAdd } = useAdd();
  const { mineFor } = useGoodWords();
  useMarkHomeViewed();

  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Home has no sort: always newest first (DS 5.19).
  const filters = useMemo(
    () => ({ ...parseFilters(searchParams), sort: "newest" as const, myServices, viewerId: viewer.id }),
    [searchParams, myServices, viewer.id],
  );
  const filtered = isFiltered(filters);
  // Single is Home's own cards; Grid and Cards show the grid rec card (DS 4.1.25).
  const mode: LayoutMode = filters.layout ?? "single";

  const cards = applyOverlays(serverCards, overlays, { kind: "home" }, viewer);
  // Search (v1.16.0): typed here, kept in the URL as ?q= without a history entry per letter.
  const [query, setQuery] = useState(filters.query);
  const searching = query.trim().length > 0;
  const found = searching ? searchHome(cards, friends, query) : null;
  const { cards: shown, unknownLength } = filterList(found ? found.cards : cards, filters);
  // No friend has recommended a match: the movie database instead (v1.17.0).
  const database = useDatabaseSearch(query, searching && shown.length === 0);
  // While searching, every match shows at once, with no new and earlier split.
  const fresh = searching ? shown : shown.filter((c) => c.isNew);
  const earlier = searching ? [] : shown.filter((c) => !c.isNew);
  // Roll-ups are about people, not titles: filters and search leave them out.
  const lines = filtered || searching ? [] : rollups;

  const [pages, setPages] = useState(restoredPages);
  useEffect(() => {
    hydrated = true;
    try {
      sessionStorage.setItem(PAGES_KEY, String(pages));
    } catch {
      // Private mode: pages just aren't remembered.
    }
  }, [pages]);

  const earlierShown = earlier.slice(0, pages * PAGE_SIZE);
  const hasMore = earlierShown.length < earlier.length;
  const [announce, setAnnounce] = useState("");
  const showEarlier = () => {
    const count = Math.min(PAGE_SIZE, earlier.length - earlierShown.length);
    setPages((p) => p + 1);
    setAnnounce(t("home.earlierLoaded", { count }));
  };

  // Earlier roll-ups show once the cards around their time have loaded.
  const oldestShown = earlierShown.at(-1);
  const freshLines = lines.filter((r) => r.isNew);
  const earlierLines = lines.filter(
    (r) => !r.isNew && pages > 0 && (!hasMore || (oldestShown && new Date(r.at).getTime() >= cardTime(oldestShown))),
  );

  const caughtUpRef = useCaughtUpEvent(fresh.length, pages);
  const groupOf = new Map(myGroups.map((g) => [g.id, g]));

  const onChange: FilterChange = (next, history) => {
    const url = `${pathname}${filtersToQuery({ ...next, query })}`;
    if (history === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  };
  const changeQuery = (value: string) => {
    setQuery(value);
    window.history.replaceState(null, "", `${pathname}${filtersToQuery({ ...filters, query: value })}`);
  };

  const renderItems = (items: Item[], first = false) =>
    items.map((item, i) =>
      item.kind === "rollup" ? (
        <li key={`rollup-${item.rollup.importId}`} className={mode === "single" ? undefined : "col-span-full"}>
          <ImportRollupLine person={item.rollup.person} count={item.rollup.count} at={new Date(item.rollup.at)} />
        </li>
      ) : mode !== "single" ? (
        <li key={item.card.title.id}>
          <RecCardGrid
            title={item.card.title}
            goodWords={item.card.goodWords}
            viewerId={viewer.id}
            href={`/title/${item.card.title.type}/${item.card.title.tmdbId}`}
            variant={mode === "grid" ? "poster" : "card"}
            isNew={item.card.isNew}
            eager={first && i < 4}
          />
        </li>
      ) : (
        <li key={item.card.title.id}>
          <HomeCard
            card={item.card}
            serverMine={serverMine[item.card.title.id] ?? null}
            // The group chip, only with the groups flag on (PRD F16.7).
            group={groupsEnabled && item.card.viaGroupId ? groupOf.get(item.card.viaGroupId) : undefined}
            eager={first && i === 0}
          />
        </li>
      ),
    );

  const bar: ReactNode = (
    <>
      {/* The switcher leads to group lists: only with the groups flag on (PRD F16.7, F16.8). */}
      {groupsEnabled && <ListBar groups={groups} currentId="home" />}
      <LiveList groupIds={groups.map((g) => g.id)} friendIds={friendIds} home />
      <h1 className="sr-only">{t("home.title")}</h1>
    </>
  );

  // Empty: nothing from anyone yet (PRD F16.3 states).
  if (cards.length === 0 && rollups.length === 0) {
    return (
      <div className="flex flex-col gap-6 pt-2">
        {bar}
        <ListMilestone />
        {hasPeople ? (
          <>
            <EmptyState headingLevel={2} title={t("home.emptyNothingTitle")} body={t("home.emptyNothingBody")} />
            {link && <FriendLinkCard me={viewer} link={link} />}
          </>
        ) : (
          <>
            <EmptyState
              showList
              headingLevel={2}
              title={t("home.emptyStartTitle")}
              body={t("home.emptyStartBody")}
              action={
                <ButtonLink {...addLink({ entryPoint: "empty_state" })} variant="primary" size="lg" icon="add">
                  {t("vouch.put")}
                </ButtonLink>
              }
            />
            {link && <FriendLinkCard me={viewer} link={link} shareVariant="secondary" />}
          </>
        )}
      </div>
    );
  }

  const nothingNew = fresh.length === 0 && freshLines.length === 0;
  const listClass = mode === "single" ? "flex flex-col" : cn(LAYOUT_LIST_CLASS[mode], "pt-4 pb-8");

  return (
    <>
      {bar}
      <ListMilestone className="mt-2 mb-4" />
      <HomeSearchField value={query} onChange={changeQuery} />
      {/* The hairline under the bar always shows on Home: the cards run edge to edge right under it (v3.9.0). */}
      <FilterBar
        filters={filters}
        stuck
        sortable={false}
        defaultLayout="single"
        resultLabel={searching ? t("homeSearch.results", { count: shown.length + (found?.people.length ?? 0) }) : t("list.goodWords", { count: shown.length })}
        onChange={onChange}
        options={{
          services: serviceCounts(cards, services, filters),
          genres: genreCounts(cards, filters),
          people: peopleCounts(cards, filters),
          hasMyServices: myServices.length > 0,
          canHideMine: hasViewerCards(cards, viewer.id),
        }}
      />
      {found && found.people.length > 0 && (
        <div className="pt-4">
          <FriendResults people={found.people} />
        </div>
      )}
      {searching && shown.length === 0 ? (
        <div className="pt-6">
          {database.state === "done" && database.titles.length > 0 ? (
            <DatabaseResults
              query={database.query}
              titles={database.titles}
              onYourList={database.titles.filter((title) => mineFor(title.id, database.mine[title.id] ?? null) !== null).map((title) => title.id)}
              onAdd={(title) => openAdd({ title, entryPoint: "home_search" })}
              wantToWatch={(title) => <WantToWatchButton title={title} look="card" />}
            />
          ) : database.state === "loading" || (database.state === "idle" && query.trim().length >= 2) ? (
            <DatabaseResultsSkeleton />
          ) : found && found.people.length > 0 ? null : (
            <EmptyState headingLevel={2} title={t("homeSearch.noneTitle", { query: query.trim() })} body={t("homeSearch.noneBody")} />
          )}
        </div>
      ) : shown.length === 0 && filtered ? (
        <div className="pt-6">
          <NoResults
            filters={filters}
            services={services}
            unknownLength={unknownLength}
            onClear={() => onChange(clearFilters(filters), "replace")}
          />
        </div>
      ) : (
        // Flush under the filter bar: the cards start right at its hairline.
        <div className="flex flex-col">
          {searching && found && found.people.length > 0 && (
            <h2 className="pb-2 text-caption font-semibold text-muted">{t("homeSearch.titles")}</h2>
          )}
          {!nothingNew && (
            <section aria-label={searching ? t("homeSearch.titles") : t("home.newCards")}>
              <ul className={listClass}>{renderItems(interleave(fresh, freshLines), true)}</ul>
            </section>
          )}
          {/* No marker here since PRD v1.6.3; this sentinel still records reaching the end of what's new. */}
          <div ref={caughtUpRef} className="h-px" />
          {earlierShown.length + earlierLines.length > 0 && (
            <section aria-label={t("home.earlierCards")} className="flex flex-col gap-8">
              <ul className={listClass}>
                {renderItems(interleave(earlierShown, earlierLines), nothingNew)}
              </ul>
              {hasMore && (
                <div className="flex justify-center">
                  <Button variant="ghost" onClick={showEarlier}>
                    {t("home.earlier")}
                  </Button>
                </div>
              )}
            </section>
          )}
          {!hasMore && !searching && <p className="pt-2 text-center text-caption text-muted">{t("home.end")}</p>}
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </>
  );
}
