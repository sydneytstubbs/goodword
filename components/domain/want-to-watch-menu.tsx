"use client";

import { t } from "@/lib/messages";
import { PosterMenu } from "./poster-menu";

/**
 * More on a Want to watch poster (PRD F17, DS 4.2.2 poster, v3.15.0): the same
 * round button as My Recs' poster menu, with Recommend this (it opens Add,
 * and putting it in takes it off Want to watch) and Remove from Want to watch
 * (at once, with Undo in the toast). Use it wherever a Want to watch poster shows.
 */
export function WantToWatchMenu({ titleName, onRecommend, onRemove }: { titleName: string; onRecommend: () => void; onRemove: () => void }) {
  return (
    <PosterMenu
      titleName={titleName}
      items={[
        { label: t("vouch.recommend"), icon: "add", onSelect: onRecommend },
        { label: t("wantToWatch.removeFromList"), icon: "remove", onSelect: onRemove, destructive: true },
      ]}
    />
  );
}
