"use client";

import type { List } from "@/components/domain/types";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/messages";
import { ListCards } from "../list/list-cards";

// Your own good words, including ones in no group (PRD F5.3), as a poster
// grid with All / Movies / Shows tabs (DS 5.6). Each poster's name says
// where it's shared, or "Only you". Empty, it has no button of its own: Add
// to list in the header is the screen's one primary action.
export function MyListCards({ list }: { list: List }) {
  return (
    <ListCards
      cards={list.cards}
      services={list.services}
      scope={{ kind: "mine" }}
      layout="posters"
      empty={<EmptyState showList headingLevel={2} title={t("you.emptyTitle")} body={t("you.emptyBody")} />}
    />
  );
}
