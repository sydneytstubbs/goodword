import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/auth/session";
import { markFriendActivityRead } from "@/lib/friends/actions";
import { groupsEnabled } from "@/lib/flags";
import { friendsOfFriendsToFind, friendsOverview } from "@/lib/friends/queries";
import { siteOrigin } from "@/lib/origin";
import { FriendsScreen } from "./friends-screen";

export const metadata: Metadata = { title: "Friends · Good Word" };

// Friends (PRD F16.1, DS 5.20): your friend link, requests to you, people from
// your groups, your friends, and requests you've sent; and Find a friend
// (v1.18.0), which also finds friends of friends who let themselves be found.
export default async function FriendsPage() {
  const { user, profile } = await requireOnboardedUser("/you/friends");
  const [overview, origin, findable] = await Promise.all([friendsOverview(user.id), siteOrigin(), friendsOfFriendsToFind()]);
  // Opening Friends marks friend Activity items read (like a group's joins).
  await markFriendActivityRead();
  return (
    <FriendsScreen
      me={{ id: user.id, name: profile.display_name }} overview={groupsEnabled ? overview : { ...overview, fromGroups: [] }} link={`${origin}/join/${overview.linkCode}`}
      findable={findable ?? []}
    />
  );
}
