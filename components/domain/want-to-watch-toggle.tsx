"use client";

import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { Button } from "../ui/button";

/**
 * Want to watch toggle (DESIGN-SYSTEM.md 4.2.17, PRD F17). aria-pressed, and
 * its name carries the title.
 * - `card` (a Home card, v3.9.0): a round button beside Recommend this, "Add
 *   to watch list" with Plus; once on, filled cobalt, "On my watch list"
 *   with Check.
 * - `block` (the title page): the full-width outline pill under Put in a
 *   good word, with the bookmark, filled once it's on.
 */
export function WantToWatchToggle({
  on,
  onToggle,
  titleName,
  look = "block",
}: {
  on: boolean;
  onToggle: () => void;
  titleName: string;
  look?: "card" | "block";
}) {
  if (look === "card") {
    return (
      <Button variant={on ? "primary" : "secondary"} shape="round" fullWidth aria-pressed={on} onClick={onToggle}>
        <Icon name={on ? "vouched" : "add"} size={20} className="max-sm:hidden" />
        {t(on ? "wantToWatch.onShort" : "wantToWatch.addShort")}
        <span className="sr-only">, {titleName}</span>
      </Button>
    );
  }
  return (
    <Button variant="outline" size="lg" shape="pill" fullWidth aria-pressed={on} onClick={onToggle}>
      <Icon name="wantToWatch" size={20} weight={on ? "fill" : "regular"} />
      {t(on ? "wantToWatch.on" : "wantToWatch.add")}
      <span className="sr-only">, {titleName}</span>
    </Button>
  );
}
