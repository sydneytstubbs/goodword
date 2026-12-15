"use client";

import NextLink from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FriendsSheet } from "@/components/domain/friends-sheet";
import { ProfileCover } from "@/components/domain/profile-cover";
import { Avatar, type Person } from "@/components/ui/avatar";
import { FriendsPill, friendsPillClass } from "@/components/domain/friends-pill";
import { Icon } from "@/components/icon";
import { ButtonLink } from "@/components/ui/button-link";
import { IconButton } from "@/components/ui/icon-button";
import { Menu } from "@/components/ui/menu";
import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";

// The top of My Recs (DS 5.6, v3.10.0, v3.11.0): your cover photo, or the
// plain band with Add a cover photo, then you, quietly, with a More menu for
// Edit profile (Settings › Profile) and the account pages. Under your name,
// how many friends you have, which opens them in a sheet (?friends=1); only
// you see it (v3.11.0). The list below has the page's title. Nothing but the
// avatar's edge sits on the picture.

const LINKS = [
  { label: () => t("profile.title"), icon: "edit", href: "/you/settings/profile" },
  { label: () => t("you.friendsLink"), icon: "friends", href: "/you/friends" },
  { label: () => t("importRecs.openButton"), icon: "add", href: "/you/import" },
  { label: () => t("you.settingsLink"), icon: "settings", href: "/you/settings" },
  { label: () => t("you.helpLink"), icon: "help", href: "/you/help" },
] as const;

export function ProfileHeader({
  person,
  cover,
  friends,
}: {
  person: Person;
  /** Your friends by name; null when they couldn't be read (the count becomes a link to Friends). */
  friends: Person[] | null;
  /** Your cover photo's URL, null for none, or undefined while the database doesn't have covers. */
  cover?: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const friendsOpen = searchParams.get("friends") === "1";
  function setFriendsOpen(open: boolean) {
    const params = new URLSearchParams(searchParams);
    if (open) params.set("friends", "1");
    else params.delete("friends");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }
  const banded = cover !== undefined;
  const avatar = <Avatar person={person} size={80} decorative edge={!banded} className={cn(banded && "ring-4 ring-surface")} />;

  return (
    <header className="relative flex flex-col items-center gap-3 pt-2">
      {banded ? (
        // The avatar overlaps the cover's bottom edge by half.
        <div className="relative mb-10 w-full">
          <ProfileCover src={cover}>
            {/* No cover yet: the way to add one, on the band itself (F1, v1.11.0). */}
            <ButtonLink href="/you/settings/profile#cover" variant="secondary" size="sm" icon="photo" className="absolute start-3 top-3">
              {t("profile.addCover")}
            </ButtonLink>
          </ProfileCover>
          <div className="absolute inset-x-0 bottom-0 flex translate-y-1/2 justify-center">{avatar}</div>
        </div>
      ) : (
        avatar
      )}
      <div className="flex flex-col items-center gap-2">
        <p className="text-title-m text-default">{person.name}</p>
        {friends === null ? (
          <NextLink href="/you/friends" className={friendsPillClass}>
            <span className="ps-1">{t("you.friendsLink")}</span>
            <Icon name="forward" size={16} className="text-muted" />
          </NextLink>
        ) : (
          <FriendsPill
            friends={friends}
            label={friends.length === 0 ? t("friends.countNone") : t("friends.count", { count: friends.length })}
            onClick={() => setFriendsOpen(true)}
          />
        )}
      </div>
      {friends && <FriendsSheet open={friendsOpen} onClose={() => setFriendsOpen(false)} friends={friends} />}
      <div className={cn("absolute end-0 top-0", banded ? "me-2 mt-4" : "-me-2")}>
        <Menu
          label={t("common.moreActions")}
          items={LINKS.map(({ label, icon, href }) => ({ label: label(), icon, onSelect: () => router.push(href) }))}
          trigger={(props) => (
            // On the band, the button sits on a raised circle so it reads on any picture.
            <IconButton icon="more" label={t("common.moreActions")} className={cn(banded && "rounded-pill bg-surface-raised shadow-md")} {...props} />
          )}
        />
      </div>
    </header>
  );
}
