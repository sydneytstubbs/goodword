"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { List } from "@/components/domain/types";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { rememberView, type ListView } from "@/lib/good-words/views";
import { t } from "@/lib/messages";
import { useAdd } from "../add-provider";
import { ListCards } from "../list/list-cards";
import { useWantToWatch } from "../want-to-watch";

// My Recs and Want to watch (PRD F5.3, F17, DS 5.6): a switch shows both
// and picks one (v1.17.0), and each is a poster grid with the same filters.
// Switching keeps the filters both lists have, and is remembered.

/** Filters that mean the same on both lists; groups and sort are My Recs' own. */
const SHARED_FILTERS = ["type", "services", "genres", "length", "mine"];

export function MyLists({ view, list }: { view: ListView; list: List }) {
  const router = useRouter();
  // False until the database has Want to watch: then it's just My Recs.
  const { available: wantToWatch } = useWantToWatch();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { addLink } = useAdd();

  function show(next: ListView) {
    if (next === view) return;
    rememberView(next);
    const params = new URLSearchParams([...searchParams].filter(([key]) => SHARED_FILTERS.includes(key)));
    params.set("view", next);
    router.push(`${pathname}?${params.toString().replace(/%2C/g, ",")}`, { scroll: false });
  }

  const name = (v: ListView) => t(v === "recs" ? "you.title" : "you.wantToWatch");
  return (
    <section aria-labelledby="list-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        {wantToWatch ? (
          <>
            <h1 id="list-title" className="sr-only">
              {name(view)}
            </h1>
            <SegmentedControl
              label={t("you.listsLabel")}
              segments={(["recs", "want-to-watch"] as const).map((v) => ({ value: v, label: name(v) }))}
              value={view}
              onValueChange={show}
              className="w-full max-w-90"
            />
          </>
        ) : (
          <h1 id="list-title" className="text-display-m text-default">
            {name("recs")}
          </h1>
        )}
        {/* What each list is, in your words (PRD F5.3 v1.10.0, F17 v1.11.0). */}
        <p className="text-body text-muted">{t(view === "recs" ? "you.recsSubhead" : "you.wantToWatchSubhead")}</p>
      </div>
      {view === "recs" ? (
        <ListCards
          key="recs"
          cards={list.cards}
          services={list.services}
          scope={{ kind: "mine" }}
          layout="posters"
          empty={
            <EmptyState
              showList
              headingLevel={2}
              title={t("you.emptyTitle")}
              body={t("you.emptyBody")}
              action={
                <ButtonLink {...addLink({ entryPoint: "empty_state" })} variant="primary" size="lg" icon="add">
                  {t("vouch.put")}
                </ButtonLink>
              }
            />
          }
        />
      ) : (
        <ListCards
          key="want-to-watch"
          cards={list.cards}
          services={list.services}
          scope={{ kind: "wantToWatch" }}
          layout="posters"
          empty={
            <EmptyState
              showList
              headingLevel={2}
              title={t("wantToWatch.emptyTitle")}
              body={t("wantToWatch.emptyBody")}
              action={
                <ButtonLink href="/home" variant="primary" size="lg">
                  {t("wantToWatch.goHome")}
                </ButtonLink>
              }
            />
          }
        />
      )}
    </section>
  );
}
