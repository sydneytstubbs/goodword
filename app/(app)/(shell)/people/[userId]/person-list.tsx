"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FriendsPill } from "@/components/domain/friends-pill";
import { FriendsSheet, type SheetFriend } from "@/components/domain/friends-sheet";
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
  relation = null,
  theirFriends = null,
  list,
}: {
  personId: string;
  name: string;
  cover?: string | null;
  groups: Group[];
  /** Your friend, a friend of a friend who allows it (v1.17.0), or neither (a group in common). */
  relation?: "friend" | "friendOfFriend" | null;
  /** Their friends you may see, on a friend's profile (v1.17.0); null for none to show. */
  theirFriends?: SheetFriend[] | null;
  list: List;
}) {
  const friend = relation === "friend";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const friendsOpen = searchParams.get("friends") === "1";
  function setFriendsOpen(open: boolean) {
    const params = new URLSearchParams(searchParams);
    if (open) params.set("friends", "1");
    else params.delete("friends");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }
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
          {relation && (
            <span className="inline-flex items-center gap-1">
              <Icon name="friends" size={16} />
              {t(friend ? "people.friend" : "people.friendOfFriend")}
            </span>
          )}
          {groups.length > 0 && <span>{t("people.shared", { groups: joinList(groups.map((g) => g.name)) })}</span>}
          <span aria-hidden="true" className="flex gap-1">
            {groups.map((g) => (
              <GroupDot key={g.id} group={g} />
            ))}
          </span>
        </p>
        {/* Their friends you may see: mutual friends, and theirs who allow friends of friends (v1.17.0). No count. */}
        {theirFriends && theirFriends.length > 0 && (
          <>
            <div className="pt-2">
              <FriendsPill friends={theirFriends} label={t("friends.theirPill", { name })} onClick={() => setFriendsOpen(true)} />
            </div>
            <FriendsSheet open={friendsOpen} onClose={() => setFriendsOpen(false)} friends={theirFriends} of={name} />
          </>
        )}
      </header>
      <ListCards
        cards={list.cards}
        services={list.services}
        scope={{ kind: "all", groupIds: [] }}
        empty={<EmptyState headingLevel={2} title={t("people.emptyTitle", { name })} body={t(friend ? "people.emptyBodyFriend" : relation === "friendOfFriend" ? "people.emptyBodyFriendOfFriend" : "people.emptyBody")} />}
      />
    </>
  );
}
