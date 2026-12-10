"use client";

import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";
import { Icon } from "../icon";
import { Menu, type MenuItem } from "../ui/menu";

/**
 * More, floating on a poster in My Recs (DS 4.2.2 poster, v3.11.0): your
 * good word's options for that title. The same round button as Share on a
 * Home card, so it reads on any artwork; it sits beside the poster's link,
 * never inside it.
 */
export function PosterMenu({ titleName, items, className }: { titleName: string; items: MenuItem[]; className?: string }) {
  return (
    <Menu
      label={t("vouch.posterMenu", { title: titleName })}
      items={items}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={t("vouch.posterMenu", { title: titleName })}
          className={cn(
            "grid size-11 place-items-center rounded-pill bg-surface-raised text-default shadow-md transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed motion-ok:active:scale-98 fc-edge",
            className,
          )}
        >
          <Icon name="more" size={20} />
        </button>
      )}
    />
  );
}
