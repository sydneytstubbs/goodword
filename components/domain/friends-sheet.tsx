"use client";

import NextLink from "next/link";
import { useState } from "react";
import { Icon } from "../icon";
import { Avatar } from "../ui/avatar";
import { ButtonLink } from "../ui/button-link";
import { EmptyState } from "../ui/empty-state";
import { Sheet } from "../ui/sheet";
import { TextField } from "../ui/text-field";
import { t } from "@/lib/messages";
import type { Person } from "./types";

// Friends sheet (DS 5.6, v3.11.0): your friends, by name, from the count on
// My Recs. Each row is a link to their Recs. Search appears once the list is
// long enough to need it. Shown only to you; nobody sees anyone else's count.

/** Past this many friends, the list gets a search field. */
export const FRIENDS_SEARCH_AT = 8;

const normalize = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

export function FriendsSheet({ open, onClose, friends }: { open: boolean; onClose: () => void; friends: Person[] }) {
  const [query, setQuery] = useState("");
  const searchable = friends.length > FRIENDS_SEARCH_AT;
  const wanted = normalize(query);
  // A name matches when it, or any word in it, starts with what's typed.
  const matches = (name: string) => normalize(name).startsWith(wanted) || normalize(name).split(/\s+/).some((word) => word.startsWith(wanted));
  const shown = wanted ? friends.filter((f) => matches(f.name)) : friends;

  function close() {
    setQuery("");
    onClose();
  }

  return (
    <Sheet open={open} onClose={close} title={t("friends.title")} tall={searchable}>
      {friends.length === 0 ? (
        // Focus starts on the message, not on Close.
        <div tabIndex={-1} data-autofocus>
          <EmptyState
            title={t("friends.emptyTitle")}
            body={t("friends.emptyBody")}
            action={
              <ButtonLink href="/you/friends" variant="primary" icon="friends" onClick={close}>
                {t("friends.addFriends")}
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Focus lands here, not in the search field, so the keyboard doesn't jump up on open. */}
          <p tabIndex={-1} data-autofocus className="text-label text-muted">
            {t("friends.count", { count: friends.length })}
          </p>
          {searchable && (
            <TextField
              label={t("friends.search")}
              hideLabel
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={t("friends.search")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              leading={<Icon name="search" size={20} />}
            />
          )}
          {shown.length === 0 ? (
            <div role="status" className="flex flex-col gap-1 py-6 text-center">
              <p className="text-body-strong text-default">{t("friends.noMatch", { query: query.trim() })}</p>
              <p className="text-body text-muted">{t("friends.noMatchBody")}</p>
            </div>
          ) : (
            <ul className="flex flex-col">
              {shown.map((friend) => (
                <li key={friend.id}>
                  <NextLink
                    href={`/people/${friend.id}`}
                    onClick={close}
                    className="-mx-2 flex min-h-14 items-center gap-3 rounded-control px-2 py-2 transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed"
                  >
                    <Avatar person={friend} size={40} decorative />
                    <span className="min-w-0 flex-1 truncate text-body text-default">{friend.name}</span>
                    <Icon name="forward" size={20} className="text-muted" />
                  </NextLink>
                </li>
              ))}
            </ul>
          )}
          <ButtonLink href="/you/friends" variant="secondary" icon="friends" className="self-start" onClick={close}>
            {t("friends.addFriends")}
          </ButtonLink>
        </div>
      )}
    </Sheet>
  );
}
