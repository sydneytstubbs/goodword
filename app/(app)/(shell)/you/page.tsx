import type { Metadata } from "next";
import { cookies } from "next/headers";
import NextLink from "next/link";
import type { List } from "@/components/domain/types";
import { Icon } from "@/components/icon";
import { GroupDot } from "@/components/ui/chip";
import { Banner } from "@/components/ui/banner";
import { TextLink } from "@/components/ui/text-link";
import { requireOnboardedUser } from "@/lib/auth/session";
import { myFriends } from "@/lib/friends/queries";
import { ownProfileImages } from "@/lib/profile-images/queries";
import { myRecs } from "@/lib/good-words/queries";
import { parseView, VIEW_COOKIE, type ListView } from "@/lib/good-words/views";
import { recordEvent } from "@/lib/events/server";
import { filterKeys } from "@/lib/events/list";
import { groupsEnabled } from "@/lib/flags";
import { listMyGroups } from "@/lib/groups/queries";
import { unfinishedImport } from "@/lib/import/queries";
import { deckHref } from "@/lib/import/paths";
import { t } from "@/lib/messages";
import { wantToWatchList } from "@/lib/want-to-watch/queries";
import { HomeScreenTip } from "./home-screen-tip";
import { MyLists } from "./my-lists";
import { ProfileHeader } from "./profile-header";

export const metadata: Metadata = { title: "My Recs · Good Word" };

/** The list to show. Before the database has Want to watch, it's always My Recs. */
async function listFor(view: ListView, region: string): Promise<{ view: ListView; list: List }> {
  if (view === "want-to-watch") {
    const saved = await wantToWatchList(region);
    if (saved) return { view, list: saved };
  }
  return { view: "recs", list: await myRecs(region) };
}

// The My Recs tab (PRD F5.3, F17, DS 5.6): you, then My Recs or your Want to
// watch (the last one you picked, unless the URL says), then your groups
// (with the flag on). Edit profile, Friends, Add recs, Settings, and Help are
// in the header's More menu; Sign out lives in Settings.
export default async function MyRecsPage({ searchParams }: PageProps<"/you">) {
  const { user, profile } = await requireOnboardedUser("/you");
  const params = await searchParams;
  const asked = parseView(typeof params.view === "string" ? params.view : null) ?? parseView((await cookies()).get(VIEW_COOKIE)?.value);
  const [groups, { view, list }, unfinished, images, friends] = await Promise.all([
    groupsEnabled ? listMyGroups(user.id) : [],
    listFor(asked ?? "recs", profile.region),
    unfinishedImport(),
    ownProfileImages(user.id),
    // A failed read only loses the count; the header links to Friends instead.
    myFriends(user.id).catch(() => null),
  ]);
  await recordEvent("list_viewed", { list: view === "recs" ? "mine" : "want_to_watch", filters: filterKeys(params), new_count: 0 }, user.id);

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-10 px-4 py-8">
      <ProfileHeader person={{ id: user.id, name: profile.display_name }} cover={images.cover} friends={friends} />
      {unfinished && (
        <Banner
          icon="edit"
          action={
            <TextLink href={deckHref(unfinished.importId, unfinished.position)} variant="standalone">
              {t("importRecs.finish")}
            </TextLink>
          }
        >
          {t("importRecs.resume", { count: unfinished.left })}
        </Banner>
      )}
      <HomeScreenTip />

      <MyLists view={view} list={list} />

      {/* Your groups, only with the groups flag on (PRD F16.7). */}
      {groupsEnabled && (
        <section className="flex max-w-reading flex-col gap-3">
          <h2 className="text-title-m text-default">{t("you.groupsHeading")}</h2>
          {groups.length === 0 ? (
            <p className="text-body text-muted">{t("you.noGroups")}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-subtle">
              {groups.map((group) => (
                <li key={group.id}>
                  <NextLink
                    href={`/list/${group.id}`}
                    className="-mx-2 flex min-h-14 items-center gap-3 rounded-control px-2 transition duration-fast ease-standard hover:bg-surface-hover"
                  >
                    <span className="grid size-5 place-items-center">
                      <GroupDot group={group} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-body text-default">{group.name}</span>
                      <span className="text-caption text-muted">{t("groups.members", { count: group.members.length })}</span>
                    </span>
                  </NextLink>
                </li>
              ))}
            </ul>
          )}
          <TextLink href="/groups/new" variant="standalone" className="gap-2 self-start">
            <Icon name="add" size={20} />
            {t("groups.createGroup")}
          </TextLink>
        </section>
      )}
    </main>
  );
}
