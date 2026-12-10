"use client";

import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { buttonClass } from "../ui/button";
import { Menu } from "../ui/menu";

// Vouch button (DESIGN-SYSTEM.md 4.2.3), the signature component.
// Not vouched: "Recommend this", which opens the title's Add page (PRD F4). Vouched: a small menu with Edit note,
// Change groups (Change who sees it, when friends are an audience: PRD F16.2),
// and Take it back (immediate, with an Undo toast).
// The icon cross-fades from Plus to Check on success.

export type VouchButtonProps = {
  vouched: boolean;
  /** lg on title detail (where it's the primary action), md in rows. */
  size?: "lg" | "md";
  /** primary on title detail; secondary in rows. */
  emphasis?: "primary" | "secondary";
  onPut: () => void;
  onEditNote: () => void;
  onChangeGroups: () => void;
  onTakeBack: () => void;
  /** Friends are an audience: the menu says "Change who sees it". */
  withFriends?: boolean;
  fullWidth?: boolean;
  /** Where the title isn't otherwise named (a Home card), it completes the button's name: "Recommend this, The Night Ferry". */
  titleName?: string;
  /** A Home card's shape (v3.9.0): a round button in sentence case, filling its half of the row. */
  round?: boolean;
  /**
   * The title page's shape (DS 4.2.3 `block`): full width, a 48px pill, the
   * label in label-caps; an outline with Check once vouched. Ignores size,
   * emphasis, and fullWidth.
   */
  block?: boolean;
};

function CrossFadeIcon({ vouched, className }: { vouched: boolean; className?: string }) {
  return (
    <span className={cn("relative grid size-5 place-items-center", className)} aria-hidden="true">
      <Icon
        name="add"
        size={20}
        className={cn("absolute transition-opacity duration-base ease-enter", vouched ? "opacity-0" : "opacity-100")}
      />
      <Icon
        name="vouched"
        size={20}
        className={cn("absolute transition-opacity duration-base ease-enter", vouched ? "opacity-100" : "opacity-0")}
      />
    </span>
  );
}

export function VouchButton({
  vouched,
  size = "md",
  emphasis = "secondary",
  onPut,
  onEditNote,
  onChangeGroups,
  onTakeBack,
  withFriends = false,
  fullWidth,
  titleName,
  round = false,
  block = false,
}: VouchButtonProps) {
  // block: the title page's full-width pill, an outline once vouched (DS 4.2.3).
  const style = block
    ? ({ size: "lg", shape: "pill", fullWidth: true } as const)
    : round
      ? ({ size: "md", shape: "round", fullWidth: true } as const)
      : { size, fullWidth };

  if (!vouched) {
    return (
      <button type="button" aria-pressed={false} onClick={onPut} className={buttonClass({ ...style, variant: block ? "primary" : emphasis })}>
        <CrossFadeIcon vouched={false} className={round ? "max-sm:hidden" : undefined} />
        {t("vouch.recommend")}
        {titleName && <span className="sr-only">, {titleName}</span>}
      </button>
    );
  }

  return (
    <Menu
      label={t("vouch.menuLabel")}
      align="start"
      fullWidth={block || round || fullWidth}
      items={[
        { label: t("vouch.editNote"), icon: "edit", onSelect: onEditNote },
        { label: withFriends ? t("vouch.changeAudience") : t("vouch.changeGroups"), icon: "group", onSelect: onChangeGroups },
        { label: t("vouch.takeBack"), icon: "remove", onSelect: onTakeBack, destructive: true },
      ]}
      trigger={(props) => (
        <button
          type="button"
          aria-pressed={true}
          {...props}
          className={
buttonClass({ ...style, variant: block ? "outline" : "wash" })
          }
        >
          <CrossFadeIcon vouched className={round ? "max-sm:hidden" : undefined} />
          {t("vouch.yours")}
        </button>
      )}
    />
  );
}
