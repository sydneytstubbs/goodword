"use client";

import NextLink from "next/link";
import { useRef } from "react";
import type { Person, Title } from "@/components/domain/types";
import { Button } from "@/components/ui/button";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { Poster } from "./poster";
import { titleMeta } from "./title-meta";
import { Icon } from "@/components/icon";
import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/icon-button";
import { TextField } from "@/components/ui/text-field";
import { QUERY_MAX } from "@/lib/good-words/filters";
import { t } from "@/lib/messages";

// Home search (PRD F16.3, DS 5.19, v1.16.0): a title among your friends'
// recs, or a friend by name. It searches what Home has loaded, as you type.

export function HomeSearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="pt-2 pb-4">
      <TextField
        ref={inputRef}
        label={t("homeSearch.label")}
        hideLabel
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={QUERY_MAX}
        placeholder={t("homeSearch.placeholder")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
        leading={<Icon name="search" size={20} />}
        trailing={
          value ? (
            <IconButton
              icon="close"
              tone="muted"
              tooltip={false}
              label={t("homeSearch.clear")}
              onClick={() => {
                onChange("");
                inputRef.current?.focus();
              }}
            />
          ) : undefined
        }
      />
    </form>
  );
}

/** Friends whose name matches, each a link to their profile. */
export function FriendResults({ people }: { people: Person[] }) {
  return (
    <section aria-labelledby="home-search-friends" className="flex flex-col gap-2 pb-6">
      <h2 id="home-search-friends" className="text-caption font-semibold text-muted">
        {t("homeSearch.friends")}
      </h2>
      <ul className="flex flex-col">
        {people.map((person) => (
          <li key={person.id}>
            <NextLink
              href={`/people/${person.id}`}
              className="flex min-h-target items-center gap-3 rounded-control py-2 text-body-strong text-default hover:bg-surface-hover"
            >
              <Avatar person={person} size={40} decorative />
              <span className="min-w-0 flex-1 truncate">{person.name}</span>
              <Icon name="forward" size={16} className="text-muted" />
            </NextLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Nothing from friends, but the movie database has it (v1.17.0): each title
 * with "None of your friends have recommended this" and Add to My Recs.
 */
export function DatabaseResults({
  query,
  titles,
  onYourList,
  onAdd,
}: {
  query: string;
  titles: Title[];
  /** Title ids already in your Recs. */
  onYourList: string[];
  onAdd: (title: Title) => void;
}) {
  return (
    <section aria-labelledby="home-search-database" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="home-search-database" className="text-title-m text-default">
          {t("homeSearch.noneTitle", { query })}
        </h2>
        <p className="text-body text-muted">{t("homeSearch.databaseBody")}</p>
      </div>
      <ul className="flex flex-col divide-y divide-subtle">
        {titles.map((title) => {
          const mine = onYourList.includes(title.id);
          return (
            <li key={title.id} className="flex items-center gap-3 py-3">
              <NextLink href={`/title/${title.type}/${title.tmdbId}`} className="shrink-0 rounded-poster fc-edge" tabIndex={-1} aria-hidden="true">
                <Poster title={title} size="row" />
              </NextLink>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <NextLink
                  href={`/title/${title.type}/${title.tmdbId}`}
                  className="truncate text-body-strong text-default underline-offset-4 hover:underline"
                >
                  {title.name}
                </NextLink>
                <span className="text-caption text-muted">{titleMeta(title)}</span>
                <span className="text-caption text-muted">{mine ? t("search.onYourList") : t("homeSearch.nobodyYet")}</span>
              </div>
              {!mine && (
                <Button variant="secondary" size="sm" icon="add" onClick={() => onAdd(title)} aria-label={t("homeSearch.addLabel", { title: title.name })}>
                  {t("homeSearch.add")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** While the movie database is searched: three rows. */
export function DatabaseResultsSkeleton() {
  return (
    <SkeletonRegion label={t("search.loading")}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 border-b border-subtle py-3">
          <Skeleton className="aspect-2/3 w-12 rounded-poster" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}
