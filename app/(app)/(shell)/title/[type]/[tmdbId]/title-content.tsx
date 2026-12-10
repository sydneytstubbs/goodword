import { Suspense, type ReactNode } from "react";
import { WhereToWatchSkeleton } from "@/components/domain/where-to-watch";
import type { TitleType } from "@/components/domain/types";
import { friendIds } from "@/lib/friends/queries";
import { titleGoodWordsWithFriends } from "@/lib/good-words/queries";
import { listMyGroups } from "@/lib/groups/queries";
import { getTitleFacts } from "@/lib/title-facts/read";
import type { CachedTitle } from "@/lib/titles/cache";
import { safeRegion } from "@/lib/titles/providers";
import { Overview } from "./overview";
import { TitleDetail } from "./title-detail";
import { WhereToWatch } from "./where-to-watch";

// The title page's content (PRD F16.4), on its own screen or beside a
// conversation on desktop (DS 5.17): the title and its preview, every good
// word you can see (friends' included) with its conversation, the vouch
// button, your groups' conversations, then where to watch, cast, why it
// matters, behind the scenes, and details (F16.12).
export async function TitleContent({
  type,
  tmdbId,
  title,
  viewer,
  region,
  conversation,
  headingLevel,
  withBack,
}: {
  type: TitleType;
  tmdbId: number;
  title: CachedTitle;
  viewer: { id: string; name: string };
  region: string;
  conversation?: ReactNode;
  headingLevel?: 1 | 2;
  withBack?: boolean;
}) {
  const groups = await listMyGroups(viewer.id);
  const [{ goodWords, mine }, facts] = await Promise.all([
    titleGoodWordsWithFriends(type, tmdbId, viewer, groups, await friendIds(viewer.id)),
    // Shared by everyone; queued here for titles that don't have them yet (F16.12).
    getTitleFacts(title.rowId).catch(() => null),
  ]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the row id stays on the server.
  const { overview, cast, rowId, ...card } = title;
  return (
    <TitleDetail
      title={card}
      goodWords={goodWords}
      mine={mine}
      headingLevel={headingLevel}
      withBack={withBack}
      whereToWatch={
        <Suspense fallback={<WhereToWatchSkeleton />}>
          <WhereToWatch type={type} tmdbId={tmdbId} region={safeRegion(region)} fromGoodWord={goodWords.length > 0} />
        </Suspense>
      }
      conversation={conversation}
      overview={overview ? <Overview text={overview} /> : undefined}
      originalTitle={title.originalTitle}
      cast={cast}
      facts={facts}
    />
  );
}
