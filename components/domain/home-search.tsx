"use client";

import NextLink from "next/link";
import { useRef } from "react";
import type { Person } from "@/components/domain/types";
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
