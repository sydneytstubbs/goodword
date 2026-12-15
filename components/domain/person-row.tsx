"use client";

import NextLink from "next/link";
import { t } from "@/lib/messages";
import { Avatar } from "../ui/avatar";
import { Button } from "../ui/button";
import { IconButton } from "../ui/icon-button";
import { Menu } from "../ui/menu";
import type { Person } from "./types";

// Person row (DESIGN-SYSTEM.md 4.2.16): one person on the Friends screen. A
// request to you (Accept, Decline), one you sent (Cancel), someone from your
// groups (Add), a friend of a friend who lets you find them (Add, v1.18.0),
// or a friend (a menu with Remove friend). Never any counts. The avatar and
// name open their profile wherever there's one you can see (v1.18.0).

export type PersonRowVariant = "incoming" | "sent" | "fromGroup" | "friend" | "friendOfFriend";

export function PersonRow({
  person,
  variant,
  groupName,
  via,
  busy = false,
  onAccept,
  onDecline,
  onCancel,
  onAdd,
  onRemove,
}: {
  person: Person;
  variant: PersonRowVariant;
  /** For someone from your groups: the group you share ("In College crew"). */
  groupName?: string;
  /** For a friend of a friend: the friend you share ("Friends with Jonah"). */
  via?: string;
  /** While a write for this row is in flight. */
  busy?: boolean;
  onAccept?: () => void;
  onDecline?: () => void;
  onCancel?: () => void;
  onAdd?: () => void;
  onRemove?: () => void;
}) {
  const caption =
    variant === "incoming"
      ? t("friends.wantsToBeFriends")
      : variant === "sent"
        ? t("friends.requested")
        : variant === "fromGroup" && groupName
          ? t("friends.inGroup", { group: groupName })
          : variant === "friendOfFriend" && via
            ? t("friends.friendsWith", { name: via })
            : null;
  // Their profile, where there's one you can see.
  const href = variant === "friend" || variant === "fromGroup" || variant === "friendOfFriend" ? `/people/${person.id}` : null;

  return (
    <li className="flex min-h-14 flex-wrap items-center gap-3 py-3">
      {href ? (
        <NextLink
          href={href}
          className="-mx-2 -my-1 flex min-h-target min-w-0 flex-1 items-center gap-3 rounded-control px-2 py-1 transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed"
        >
          <Avatar person={person} size={40} decorative />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body-strong text-default">{person.name}</span>
            {caption && <span className="text-caption text-muted">{caption}</span>}
          </span>
        </NextLink>
      ) : (
        <>
          <Avatar person={person} size={40} decorative />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body-strong text-default">{person.name}</span>
            {caption && <span className="text-caption text-muted">{caption}</span>}
          </div>
        </>
      )}
      <div className="flex shrink-0 items-center gap-3">
        {variant === "incoming" && (
          <>
            <Button variant="ghost" aria-label={t("friends.declineName", { name: person.name })} disabled={busy} onClick={onDecline}>
              {t("friends.decline")}
            </Button>
            <Button variant="secondary" aria-label={t("friends.acceptName", { name: person.name })} disabled={busy} onClick={onAccept}>
              {t("friends.accept")}
            </Button>
          </>
        )}
        {variant === "sent" && onCancel && (
          <Button variant="ghost" aria-label={t("friends.cancelName", { name: person.name })} disabled={busy} onClick={onCancel}>
            {t("friends.cancel")}
          </Button>
        )}
        {(variant === "fromGroup" || variant === "friendOfFriend") && (
          <Button variant="secondary" icon="add" aria-label={t("friends.addName", { name: person.name })} disabled={busy} onClick={onAdd}>
            {t("friends.add")}
          </Button>
        )}
        {variant === "friend" && onRemove && (
          <Menu
            label={t("friends.menu", { name: person.name })}
            items={[{ label: t("friends.remove"), icon: "remove", destructive: true, onSelect: onRemove }]}
            trigger={(props) => <IconButton icon="more" tone="muted" label={t("friends.menu", { name: person.name })} tooltipAlign="end" {...props} />}
          />
        )}
      </div>
    </li>
  );
}
