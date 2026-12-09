"use client";

import { useRouter } from "next/navigation";
import { Avatar, type Person } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { IconButton } from "@/components/ui/icon-button";
import { Menu } from "@/components/ui/menu";
import { t } from "@/lib/messages";
import { useAdd } from "../add";

// My list's header (DS 5.6, v3.7.0): the page name with a More menu for the
// account pages, then you (avatar and serif name), then the two full-width
// pills: Add to list (the screen's one primary action) and Edit profile.
export function ProfileHeader({ person }: { person: Person }) {
  const router = useRouter();
  const { openAdd } = useAdd();

  const menu = [
    { label: t("you.friendsLink"), icon: "friends", href: "/you/friends" },
    { label: t("importRecs.openButton"), icon: "add", href: "/you/import" },
    { label: t("you.settingsLink"), icon: "settings", href: "/you/settings" },
    { label: t("you.helpLink"), icon: "help", href: "/you/help" },
  ] as const;

  return (
    <header className="flex flex-col items-center gap-6">
      <div className="flex w-full items-center">
        {/* Balances the menu button, so the name sits in the true center. */}
        <span aria-hidden="true" className="size-target shrink-0" />
        <h1 className="flex-1 text-center text-label-caps text-default">{t("you.title")}</h1>
        <Menu
          label={t("common.moreActions")}
          items={menu.map(({ label, icon, href }) => ({ label, icon, onSelect: () => router.push(href) }))}
          trigger={(props) => <IconButton icon="more" label={t("common.moreActions")} {...props} />}
        />
      </div>
      <div className="flex flex-col items-center gap-3">
        <Avatar person={person} size={56} decorative />
        <p className="text-display-m text-default">{person.name}</p>
      </div>
      <div className="grid w-full max-w-reading grid-cols-2 gap-3">
        <Button variant="primary" size="lg" shape="pill" fullWidth onClick={() => openAdd({ entryPoint: "my_list" })}>
          {t("you.addToList")}
        </Button>
        <ButtonLink href="/you/settings" variant="outline" size="lg" shape="pill" fullWidth>
          {t("you.editProfile")}
        </ButtonLink>
      </div>
    </header>
  );
}
