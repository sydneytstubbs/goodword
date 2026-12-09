"use client";

import NextLink from "next/link";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { peopleTone, toneBg, type PeopleTone } from "@/lib/people-color";
import { Icon, type IconName } from "../icon";

// Chips (DESIGN-SYSTEM.md 4.1.9). Group chip says which list; filter chip
// narrows what's shown. Group chips are 32px; filter chips 36px (v3.9.0).
// Hit area 44px.

export type Group = { id: string; name: string };

export function GroupDot({
  group,
  tone,
  className,
}: {
  group: Pick<Group, "id">;
  /** Normally derived from the group id; set it to pin a tone (marketing mockups). */
  tone?: PeopleTone;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-2 shrink-0 rounded-pill", toneBg[tone ?? peopleTone(group.id)], className)}
    />
  );
}

const groupChipClass =
  "relative inline-flex h-8 items-center gap-2 rounded-pill bg-surface-sunken px-3 text-caption font-medium text-default fc-edge";

/** "Friends", in the group chip's style (PRD F16.2): a good word shared with your friends. */
export function FriendsChip({ label }: { label: string }) {
  return (
    <span className={groupChipClass}>
      <Icon name="friends" size={16} className="text-muted" />
      {label}
    </span>
  );
}

/** Not interactive, unless `href` makes it a link to that list. */
export function GroupChip({ group, href }: { group: Group; href?: string }) {
  const content = (
    <>
      <GroupDot group={group} />
      {group.name}
    </>
  );
  if (!href) return <span className={groupChipClass}>{content}</span>;
  return (
    <NextLink
      href={href}
      className={cn(
        groupChipClass,
        "transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed before:absolute before:inset-x-0 before:-inset-y-1.5",
      )}
    >
      {content}
    </NextLink>
  );
}

export type FilterChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  label: string;
  selected: boolean;
  /** Optional count, e.g. "Netflix 12". */
  count?: number;
};

export function FilterChip({ label, selected, count, className, ...props }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "relative inline-flex h-9 shrink-0 items-center gap-1 rounded-pill px-4 text-label font-medium transition duration-fast ease-standard",
        "before:absolute before:inset-x-0 before:-inset-y-1 motion-ok:active:scale-98 fc-edge",
        selected
          ? "bg-inverse text-inverse fc-selected"
          : "border border-subtle bg-surface-raised text-default hover:bg-surface-hover active:bg-surface-pressed",
        className,
      )}
      {...props}
    >
      {selected && <Icon name="vouched" size={16} />}
      {label}
      {count !== undefined && (
        <span className={cn("tabular-nums", selected ? "text-inverse" : "text-muted")}>{count}</span>
      )}
    </button>
  );
}

/**
 * A chip that opens something rather than toggling: "Filters" (4.1.9).
 * `count` is how many of the filters inside are on. With `icon`, the icon
 * leads and there's no caret; `iconOnly` shows just the icon (and the count),
 * with the label as its name.
 */
export function ChipButton({
  label,
  count = 0,
  countLabel,
  icon,
  iconOnly = false,
  className,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  label: string;
  count?: number;
  countLabel?: string;
  icon?: IconName;
  iconOnly?: boolean;
}) {
  const name = count > 0 ? countLabel : iconOnly ? label : undefined;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={name}
      className={cn(
        "relative inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-pill border text-label font-medium transition duration-fast ease-standard",
        "before:absolute before:inset-x-0 before:-inset-y-1 motion-ok:active:scale-98 fc-edge",
        iconOnly ? "min-w-11 px-3" : "px-4",
        count > 0 ? "border-strong bg-surface-raised text-default" : "border-subtle bg-surface-raised text-default",
        "hover:bg-surface-hover active:bg-surface-pressed",
        className,
      )}
      {...props}
    >
      {icon && <Icon name={icon} size={iconOnly ? 20 : 16} />}
      {!iconOnly && label}
      {count > 0 && <span className="tabular-nums">{count}</span>}
      {!icon && <Icon name="switcher" size={16} className="text-muted" />}
    </button>
  );
}

/** An active filter you can take off: its name and an X, named "Remove Drama" (4.1.9). */
export function RemovableChip({ label, removeLabel, onRemove }: { label: string; removeLabel: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={removeLabel}
      className={cn(
        "relative inline-flex h-9 shrink-0 items-center gap-1 rounded-pill border border-subtle bg-surface-raised ps-4 pe-3 text-label font-medium text-default transition duration-fast ease-standard",
        "before:absolute before:inset-x-0 before:-inset-y-1 hover:bg-surface-hover active:bg-surface-pressed motion-ok:active:scale-98 fc-edge",
      )}
    >
      {label}
      <Icon name="close" size={16} className="text-muted" />
    </button>
  );
}

/**
 * A group chip that picks which group's conversation to show (DS 5.17). A
 * link that replaces the URL's `?group=`; the current one is filled.
 */
export function GroupChoiceChip({ group, href, selected }: { group: Group; href: string; selected: boolean }) {
  return (
    <NextLink
      href={href}
      replace
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "relative inline-flex h-8 shrink-0 items-center gap-2 rounded-pill px-3 text-label font-medium transition duration-fast ease-standard",
        "before:absolute before:inset-x-0 before:-inset-y-1.5 motion-ok:active:scale-98 fc-edge",
        selected
          ? "bg-inverse text-inverse fc-selected"
          : "border border-subtle bg-surface-raised text-default hover:bg-surface-hover active:bg-surface-pressed",
      )}
    >
      <GroupDot group={group} />
      {group.name}
    </NextLink>
  );
}
