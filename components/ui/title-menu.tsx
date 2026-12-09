"use client";

import { cn } from "@/lib/cn";
import { Icon } from "../icon";
import { Menu } from "./menu";

// Title menu (DESIGN-SYSTEM.md 4.1.22): a page title that switches what the
// page shows, like My Recs and Want to watch. The current view's name in
// `display-m` with a caret; its menu checks the current one. A menu button,
// so it's keyboard and screen-reader friendly like any menu (4.1.12).

export type TitleMenuItem = { label: string; selected: boolean; onSelect: () => void };

export function TitleMenu({ label, items, className }: { label: (current: string) => string; items: TitleMenuItem[]; className?: string }) {
  const current = items.find((item) => item.selected) ?? items[0];
  return (
    <Menu
      label={label(current.label)}
      align="start"
      items={items.map((item) => ({ label: item.label, icon: item.selected ? "vouched" : undefined, onSelect: item.onSelect }))}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={label(current.label)}
          className={cn(
            "-mx-2 inline-flex min-h-target items-center gap-2 rounded-control px-2 text-display-m text-default transition duration-fast ease-standard hover:bg-surface-hover fc-edge",
            className,
          )}
        >
          {current.label}
          <Icon name="switcher" size={24} className="text-muted" />
        </button>
      )}
    />
  );
}
