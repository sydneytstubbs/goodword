"use client";

import { ProfileCover } from "@/components/domain/profile-cover";
import { Avatar } from "@/components/ui/avatar";
import type { List } from "@/components/domain/types";
import { Icon } from "@/components/icon";
import { GroupDot, type Group } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { joinList } from "@/lib/format";
import { t } from "@/lib/messages";
import { ListCards } from "../../list/list-cards";

// Person view (PRD F8): their cover photo, or the plain band (F1, v1.11.0),
// their name, the groups you share (and whether they're your friend), and
// their good words you can see, with the usual filters. The empty scope keeps
// your own pending good words out of their Recs.
export function PersonList({
  personId,
  name,
  cover,
  groups,
  friend = false,
  list,
}: {
  personId: string;
  name: string;
  cover?: string | null;
  groups: Group[];
  friend?: boolean;
  list: List;
}) {
  return (
    <>
      {/* Like My Recs (DS 5.6, v3.17.0): their cover, or the plain band, with their photo over its bottom edge. */}
      <header className="flex flex-col items-center gap-2 text-center">
        <div className="relative mb-10 w-full">
          <ProfileCover src={cover ?? null} />
          <div className="absolute inset-x-0 bottom-0 flex translate-y-1/2 justify-center">
            <Avatar person={{ id: personId, name }} size={80} decorative className="ring-4 ring-surface" />
          </div>
        </div>
        <h1 className="text-title-l text-default break-words">{t("people.title", { name })}</h1>
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-caption text-muted">
          {friend && (
            <span className="inline-flex items-center gap-1">
              <Icon name="friends" size={16} />
              {t("people.friend")}
            </span>
          )}
          {groups.length > 0 && <span>{t("people.shared", { groups: joinList(groups.map((g) => g.name)) })}</span>}
          <span aria-hidden="true" className="flex gap-1">
            {groups.map((g) => (
              <GroupDot key={g.id} group={g} />
            ))}
          </span>
        </p>
      </header>
      <ListCards
        cards={list.cards}
        services={list.services}
        scope={{ kind: "all", groupIds: [] }}
        empty={<EmptyState headingLevel={2} title={t("people.emptyTitle", { name })} body={friend ? t("people.emptyBodyFriend") : t("people.emptyBody")} />}
      />
    </>
  );
}
