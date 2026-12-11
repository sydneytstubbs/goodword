"use client";

import type { ReactNode } from "react";
import { RecCardDetail } from "@/components/domain/rec-card";
import { TitleBack } from "@/components/domain/title-back";
import { TitleGoodWords } from "@/components/domain/title-good-words";
import type { MyGoodWord, Title, TitlePageGoodWord } from "@/components/domain/types";
import type { CastMember } from "@/lib/tmdb/normalize";
import type { ShownFacts } from "@/lib/title-facts/verify";
import { VouchButton } from "@/components/domain/vouch-button";
import { useAdd } from "../../../add-provider";
import { useGoodWords } from "../../../good-words";
import { WantToWatchButton } from "../../../want-to-watch";

// The title page (PRD F16.4, DS 5.7): the poster with Back on it, the title,
// how many people you know recommend it, the vouch button (this
// screen's one primary action), the overview, then From your friends, your
// groups' conversations (groups flag on), and where to watch and details,
// collapsed. Your own good word reflects pending changes at once.
export function TitleDetail({
  title,
  goodWords,
  mine: serverMine,
  whereToWatch,
  conversation,
  overview,
  originalTitle,
  cast,
  facts,
  headingLevel = 1,
  withBack = false,
}: {
  title: Title;
  /** Every good word you can see, yours first. */
  goodWords: TitlePageGoodWord[];
  mine: MyGoodWord | null;
  whereToWatch: ReactNode;
  conversation?: ReactNode;
  overview?: ReactNode;
  originalTitle?: string;
  /** Top billed cast (PRD F16.12). */
  cast?: CastMember[];
  /** Cultural context and Behind the scenes (F16.12). */
  facts?: ShownFacts | null;
  /** Beside a conversation on desktop, the conversation has the page's h1. */
  headingLevel?: 1 | 2;
  /** Back on the poster: the title page on its own, not beside a conversation. */
  withBack?: boolean;
}) {
  const { viewer, groups, friends, mineFor, takeBack } = useGoodWords();
  const { openAdd, editGoodWord } = useAdd();
  const mine = mineFor(title.id, serverMine);
  const serverOwn = goodWords.find((g) => g.person.id === viewer.id);
  const others = goodWords.filter((g) => g.person.id !== viewer.id);
  // Yours, as it stands with pending changes. One just put in has no id or
  // conversation yet, so it shows without Comment.
  const own: TitlePageGoodWord | null = mine && {
    goodWordId: serverOwn?.goodWordId ?? "pending",
    conversation: serverOwn?.conversation,
    person: viewer,
    note: mine.note || undefined,
    at: new Date(mine.createdAt),
    groups: groups.filter((g) => mine.groupIds.includes(g.id)).map(({ id, name }) => ({ id, name })),
    // Shared with your friends (PRD F16.2).
    friends: Boolean(friends && mine.friendsSharedAt) || undefined,
  };

  return (
    <RecCardDetail
      title={title}
      headingLevel={headingLevel}
      back={withBack ? <TitleBack /> : undefined}
      knownCount={others.length}
      vouchButton={
        <VouchButton
          vouched={mine !== null}
          // The Home card's buttons, side by side (DS 4.2.2 detail, v3.16.0).
          round
          titleName={title.name}
          onPut={() => openAdd({ title, entryPoint: "title" })}
          onEditNote={() => editGoodWord(title, "note")}
          onChangeGroups={() => editGoodWord(title, "audience")}
          onTakeBack={() => mine && takeBack(title, mine)}
          withFriends={friends !== null}
        />
      }
      wantToWatchButton={mine === null && <WantToWatchButton title={title} look="card" />}
      overview={overview}
      people={
        <TitleGoodWords
          title={title}
          goodWords={own ? [own, ...others] : others}
          viewer={viewer}
          headingLevel={headingLevel === 1 ? 2 : 3}
        />
      }
      conversation={conversation}
      whereToWatch={whereToWatch}
      originalTitle={originalTitle}
      cast={cast}
      facts={facts}
    />
  );
}
