"use client";

import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { Button } from "../ui/button";

/**
 * Want to watch toggle (DESIGN-SYSTEM.md 4.2.17, PRD F17): Add to my want to
 * watch, or On your want to watch once it's there. aria-pressed, and the
 * bookmark fills when it's on. Quiet (ghost) on a Home card; on the title
 * page, the full-width outline pill under Put in a good word.
 */
export function WantToWatchToggle({
  on,
  onToggle,
  titleName,
  block = false,
}: {
  on: boolean;
  onToggle: () => void;
  titleName: string;
  block?: boolean;
}) {
  return (
    <Button variant={block ? "outline" : "ghost"} {...(block ? { size: "lg", shape: "pill", fullWidth: true } : {})} aria-pressed={on} onClick={onToggle}>
      <Icon name="wantToWatch" size={20} weight={on ? "fill" : "regular"} />
      {t(on ? "wantToWatch.on" : "wantToWatch.add")}
      <span className="sr-only">, {titleName}</span>
    </Button>
  );
}
