"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { LAYOUT_MODES, type LayoutMode } from "@/lib/layout-mode";
import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { Tooltip } from "../ui/tooltip";

// View mode toggle (DS 4.1.25): Grid, Cards, and Single, as an icon-only
// segmented control (4.1.8). A radio group; arrow keys move and pick.

const ICON = { grid: "layoutGrid", cards: "layoutCards", single: "layoutSingle" } as const;

export function ViewModeToggle({ value, onValueChange, className }: { value: LayoutMode; onValueChange: (value: LayoutMode) => void; className?: string }) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const index = LAYOUT_MODES.indexOf(value);

  function onKeyDown(e: KeyboardEvent) {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let next: number | undefined;
    if (delta) next = (index + delta + LAYOUT_MODES.length) % LAYOUT_MODES.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = LAYOUT_MODES.length - 1;
    if (next === undefined) return;
    e.preventDefault();
    onValueChange(LAYOUT_MODES[next]);
    refs.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label={t("layout.label")} onKeyDown={onKeyDown} className={cn("flex shrink-0 rounded-control bg-surface-sunken p-0.5", className)}>
      {LAYOUT_MODES.map((mode, i) => {
        const selected = mode === value;
        const label = t(`layout.${mode}`);
        return (
          <Tooltip key={mode} content={label}>
            <button
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={label}
              tabIndex={selected ? 0 : -1}
              onClick={() => onValueChange(mode)}
              // 36px buttons; the track's padding and the row around them make the 44px hit area.
              className={cn(
                "relative grid size-9 place-items-center rounded-control transition duration-fast ease-standard before:absolute before:-inset-1",
                selected ? "bg-surface-raised text-default shadow-sm fc-selected" : "text-muted hover:text-default",
              )}
            >
              <Icon name={ICON[mode]} size={20} />
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}
