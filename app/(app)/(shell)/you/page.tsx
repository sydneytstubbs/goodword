import type { Metadata } from "next";
import NextLink from "next/link";
import { Icon } from "@/components/icon";
import { GroupDot } from "@/components/ui/chip";
import { Banner } from "@/components/ui/banner";
import { TextLink } from "@/components/ui/text-link";
import { requireOnboardedUser } from "@/lib/auth/session";
import { myList } from "@/lib/good-words/queries";
import { recordEvent } from "@/lib/events/server";
import { filterKeys } from "@/lib/events/list";
import { groupsEnabled } from "@/lib/flags";
import { listMyGroups } from "@/lib/groups/queries";
import { unfinishedImport } from "@/lib/import/queries";
import { deckHref } from "@/lib/import/paths";
import { t } from "@/lib/messages";
import { HomeScreenTip } from "./home-screen-tip";
import { MyListCards } from "./my-list-cards";
import { ProfileHeader } from "./profile-header";

export const metadata: Metadata = { title: "My list · Good Word" };

// The My list tab (PRD F5.3, DS 5.6): you, then your own good words as a
// poster grid, then your groups (with the flag on). Friends, Settings, and
// Help are in the header's More menu; Sign out lives in Settings.
export default async function MyListPage({ searchParams }: PageProps<"/you">) {
  const { user, profile } = await requireOnboardedUser("/you");
  const [groups, list, unfinished] = await Promise.all([
    groupsEnabled ? listMyGroups(user.id) : [],
    myList(profile.region),
    unfinishedImport(),
  ]);
  await recordEvent("list_viewed", { list: "mine", filters: filterKeys(await searchParams), new_count: 0 }, user.id);

  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-10 px-4 py-8">
      <ProfileHeader person={{ id: user.id, name: profile.display_name }} />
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

      <MyListCards list={list} />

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
