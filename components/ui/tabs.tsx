"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

// Tabs (DESIGN-SYSTEM.md 4.1.21): views of one set, like My list's All /
// Movies / Shows. Labels in label-caps with a 3px underline on the selected
// tab. A tablist with automatic activation: arrow keys, Home, and End move
// the selection and focus together, and only the selected tab is in the tab
// order. Every tab controls the one panel, `panelId`.

export type Tab<T extends string> = { value: T; label: string };

export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onValueChange,
  panelId,
  className,
}: {
  label: string;
  tabs: Tab<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** The id of the element the tabs filter, labelled by the selected tab. */
  panelId: string;
  className?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const index = Math.max(0, tabs.findIndex((tab) => tab.value === value));

  function onKeyDown(e: KeyboardEvent) {
    const delta = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    let next: number | undefined;
    if (delta) next = (index + delta + tabs.length) % tabs.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = tabs.length - 1;
    if (next === undefined) return;
    e.preventDefault();
    onValueChange(tabs[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cn("flex border-b border-subtle", className)}>
      {tabs.map((tab, i) => {
        const selected = i === index;
        return (
          <button
            key={tab.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={tabId(panelId, tab.value)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(tab.value)}
            className={cn(
              "-mb-px min-h-target flex-1 border-b-3 px-3 text-label-caps transition-colors duration-fast ease-standard fc-edge",
              selected ? "border-current text-default" : "border-transparent text-muted hover:text-default",
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

/** The id of a tab, for the panel's aria-labelledby. */
export const tabId = (panelId: string, value: string) => `${panelId}-tab-${value}`;
