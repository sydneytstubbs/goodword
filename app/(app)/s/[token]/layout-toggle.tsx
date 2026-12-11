"use client";

import { usePathname, useRouter } from "next/navigation";
import { ViewModeToggle } from "@/components/domain/view-mode-toggle";
import type { LayoutMode } from "@/lib/layout-mode";

/** The shared list's view mode (DS 4.1.25): replaces the URL, the default (Cards) left out. */
export function SharedLayoutToggle({ value }: { value: LayoutMode }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <ViewModeToggle
      value={value}
      onValueChange={(layout) => router.replace(layout === "cards" ? pathname : `${pathname}?layout=${layout}`, { scroll: false })}
    />
  );
}
