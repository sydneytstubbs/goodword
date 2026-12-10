import { AvatarPhotosProvider } from "@/components/ui/avatar";
import { avatarUrls } from "@/lib/profile-images/actions";
import { ownProfileImages } from "@/lib/profile-images/queries";
import { safeRegion } from "@/lib/titles/providers";
import { wantToWatchKeys } from "@/lib/want-to-watch/queries";
import { unreadActivityCount } from "@/lib/conversations/queries";
import { friendCount } from "@/lib/friends/queries";
import { sharePrompt } from "@/lib/share-prompt/queries";
import { listMyGroups, newGoodWordCounts } from "@/lib/groups/queries";
import { groupsEnabled } from "@/lib/flags";
import { createClient } from "@/lib/supabase/server";
import { ActivityCountProvider } from "./activity-count";
import { AddProvider } from "./add-provider";
import { AppNav } from "./app-nav";
import { GoodWordsProvider } from "./good-words";
import { ListNewsProvider } from "./list-news";
import { SharePrompt } from "./share-prompt";
import { ShellChrome } from "./shell-chrome";
import { WantToWatchProvider } from "./want-to-watch";

// Signed-in chrome: the tab bar or rail (DS 4.2.8), with Add a page any
// screen links to, and the viewer's good words written
// optimistically everywhere at once. Each page still checks who's signed in;
// New good words since your last visit badge the List tab and switcher
// (PRD F5.5). The Activity bell's unread count stays live (PRD F14). Your Want
// to watch toggles everywhere at once (F17), and avatars show people's photos
// (F2.4).
export default async function ShellLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  const [groups, profile, newCounts, activityCount] = userId
    ? await Promise.all([
        listMyGroups(userId),
        supabase.from("profiles").select("display_name, region").eq("user_id", userId).maybeSingle(),
        newGoodWordCounts(),
        unreadActivityCount(),
      ])
    : [[], null, {}, 0];
  const viewer = { id: userId ?? "", name: (profile?.data?.display_name as string | null | undefined) ?? "" };
  // Your streaming services in your region, for "On my services" (P1).
  const region = safeRegion(profile?.data?.region as string | null | undefined);
  const { data: services } = userId
    ? await supabase.from("streaming_services").select("provider_ids").eq("user_id", userId).eq("region", region).maybeSingle()
    : { data: null };
  const myServices = (services?.provider_ids as number[] | null | undefined) ?? [];
  // Friends are an audience (PRD F16.2).
  const friends = userId ? { count: await friendCount(userId) } : null;
  // "Share your Recs with friends?", once after the flip (PRD F16.10).
  const prompt = userId ? await sharePrompt(userId).catch(() => null) : null;
  const [wantToWatch, images] = userId ? await Promise.all([wantToWatchKeys().catch(() => null), ownProfileImages(userId)]) : [null, null];
  const photo = images?.avatar;

  return (
    <AvatarPhotosProvider load={avatarUrls} seed={userId ? { [userId]: photo ?? null } : {}}>
      <GoodWordsProvider viewer={viewer} groups={groups} friends={friends} myServices={myServices}>
        <WantToWatchProvider keys={wantToWatch}>
          {/* With groups off there are no group lists to badge (PRD F16.7). */}
          <ListNewsProvider counts={groupsEnabled ? newCounts : {}}>
            <ActivityCountProvider userId={viewer.id} initialCount={activityCount}>
              <AddProvider>
                <ShellChrome>{children}</ShellChrome>
                {prompt && <SharePrompt friends={prompt.friends} goodWords={prompt.goodWords} />}
                <AppNav groups={groupsEnabled ? groups.map(({ id, name }) => ({ id, name })) : []} />
              </AddProvider>
            </ActivityCountProvider>
          </ListNewsProvider>
        </WantToWatchProvider>
      </GoodWordsProvider>
    </AvatarPhotosProvider>
  );
}
