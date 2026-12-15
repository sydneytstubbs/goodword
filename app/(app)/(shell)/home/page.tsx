import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/auth/session";
import { recordEvent } from "@/lib/events/server";
import { filterKeys, newCount } from "@/lib/events/list";
import { friendIds, myFriendLinkCode, myFriends } from "@/lib/friends/queries";
import { homeList } from "@/lib/good-words/queries";
import { listMyGroups } from "@/lib/groups/queries";
import { siteOrigin } from "@/lib/origin";
import { tourDue } from "@/lib/tour/queries";
import { HomeScreen } from "./home-screen";
import { Tour } from "./tour";

export const metadata: Metadata = { title: "Home · Good Word" };

// Home (PRD F16.3, DS 5.19): every title with a good word from someone else
// you can see, from the one card query.
export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const { user, profile } = await requireOnboardedUser("/home");
  const groups = await listMyGroups(user.id);
  const [home, friends, people, tour] = await Promise.all([
    homeList(user.id, profile.region),
    friendIds(user.id),
    myFriends(user.id),
    tourDue(user.id, profile.onboarded_at),
  ]);
  const empty = home.list.cards.length === 0 && home.rollups.length === 0;
  // The empty states offer your friend link.
  const link = empty ? `${await siteOrigin()}/join/${await myFriendLinkCode()}` : null;
  await recordEvent("list_viewed", { list: "home", filters: filterKeys(await searchParams), new_count: newCount(home.list.cards) }, user.id);
  return (
    // No gap: the filter bar sits right under the header, and the cards right under it (DS 5.19, v3.10.0).
    <main className="mx-auto flex w-full max-w-reading flex-col px-4 pb-12">
      <HomeScreen
        groups={groups}
        cards={home.list.cards}
        services={home.list.services}
        rollups={home.rollups}
        mine={home.mine}
        friendIds={friends}
        friends={people}
        link={link}
        hasPeople={groups.length > 0 || friends.length > 0}
      />
      <Tour due={tour} />
    </main>
  );
}
