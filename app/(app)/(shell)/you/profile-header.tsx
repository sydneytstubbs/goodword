"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar, type Person } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/icon-button";
import { Menu, type MenuItem } from "@/components/ui/menu";
import { t } from "@/lib/messages";
import { EditProfile } from "./edit-profile";

// The top of My Recs (DS 5.6, v3.8.0): you, quietly, with a More menu for
// Edit profile and the account pages. The list below has the page's title.
export function ProfileHeader({ person, photo }: { person: Person; /** Your photo's URL; undefined when photos aren't on yet. */ photo: string | null | undefined }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  const links = [
    { label: t("you.friendsLink"), icon: "friends", href: "/you/friends" },
    { label: t("importRecs.openButton"), icon: "add", href: "/you/import" },
    { label: t("you.settingsLink"), icon: "settings", href: "/you/settings" },
    { label: t("you.helpLink"), icon: "help", href: "/you/help" },
  ] as const;
  const items: MenuItem[] = [
    ...(photo !== undefined ? [{ label: t("profile.title"), icon: "edit" as const, onSelect: () => setEditing(true) }] : []),
    ...links.map(({ label, icon, href }) => ({ label, icon, onSelect: () => router.push(href) })),
  ];

  return (
    <header className="relative flex flex-col items-center gap-3 pt-2">
      <div className="absolute end-0 top-0 -me-2">
        <Menu label={t("common.moreActions")} items={items} trigger={(props) => <IconButton icon="more" label={t("common.moreActions")} {...props} />} />
      </div>
      <Avatar person={person} size={80} decorative />
      <p className="text-title-m text-default">{person.name}</p>
      {photo !== undefined && <EditProfile open={editing} onClose={() => setEditing(false)} person={person} photo={photo} />}
    </header>
  );
}
