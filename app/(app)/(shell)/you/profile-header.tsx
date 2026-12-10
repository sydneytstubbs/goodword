"use client";

import { useRouter } from "next/navigation";
import { ProfileCover } from "@/components/domain/profile-cover";
import { Avatar, type Person } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/icon-button";
import { Menu } from "@/components/ui/menu";
import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";

// The top of My Recs (DS 5.6, v3.10.0): your cover photo if you have one,
// then you, quietly, with a More menu for Edit profile (Settings › Profile)
// and the account pages. The list below has the page's title.

const LINKS = [
  { label: () => t("profile.title"), icon: "edit", href: "/you/settings/profile" },
  { label: () => t("you.friendsLink"), icon: "friends", href: "/you/friends" },
  { label: () => t("importRecs.openButton"), icon: "add", href: "/you/import" },
  { label: () => t("you.settingsLink"), icon: "settings", href: "/you/settings" },
  { label: () => t("you.helpLink"), icon: "help", href: "/you/help" },
] as const;

export function ProfileHeader({ person, cover }: { person: Person; /** Your cover photo's URL, if you have one. */ cover?: string | null }) {
  const router = useRouter();
  const avatar = <Avatar person={person} size={80} decorative edge={!cover} className={cn(cover && "ring-4 ring-surface")} />;

  return (
    <header className="relative flex flex-col items-center gap-3 pt-2">
      {cover ? (
        // The avatar overlaps the cover's bottom edge by half.
        <div className="relative mb-10 w-full">
          <ProfileCover src={cover} />
          <div className="absolute inset-x-0 bottom-0 flex translate-y-1/2 justify-center">{avatar}</div>
        </div>
      ) : (
        avatar
      )}
      <p className="text-title-m text-default">{person.name}</p>
      <div className={cn("absolute end-0 top-0", cover ? "me-2 mt-4" : "-me-2")}>
        <Menu
          label={t("common.moreActions")}
          items={LINKS.map(({ label, icon, href }) => ({ label: label(), icon, onSelect: () => router.push(href) }))}
          trigger={(props) => (
            // On the cover, the button sits on a raised circle so it reads on any picture.
            <IconButton icon="more" label={t("common.moreActions")} className={cn(cover && "rounded-pill bg-surface-raised shadow-md")} {...props} />
          )}
        />
      </div>
    </header>
  );
}
