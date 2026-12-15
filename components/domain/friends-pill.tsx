"use client";

import { Icon } from "../icon";
import { AvatarStack } from "../ui/avatar";
import type { Person } from "./types";

// Friends pill (DS 4.2.21, v3.19.0): a few friends' faces, a label, and a
// caret, so it reads as something to tap. Opens a friends sheet.

export const friendsPillClass =
  "inline-flex min-h-target items-center gap-2 rounded-pill border border-strong bg-surface-raised ps-2 pe-3 text-label font-semibold text-default transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed fc-edge";

export function FriendsPill({ friends, label, onClick }: { friends: Person[]; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-haspopup="dialog" className={friendsPillClass}>
      {friends.length > 0 ? (
        <span aria-hidden="true" className="inline-flex">
          <AvatarStack people={friends.slice(0, 3)} size={24} ring="surface-raised" />
        </span>
      ) : (
        <span className="ps-1" />
      )}
      <span>{label}</span>
      <Icon name="forward" size={16} className="text-muted" />
    </button>
  );
}
