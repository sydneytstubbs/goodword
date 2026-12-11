import type { Metadata } from "next";
import { SubPage } from "@/components/domain/sub-page";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { SettingsGroup, SettingsRow } from "@/components/ui/settings-rows";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underMyRecs } from "@/lib/breadcrumbs";
import { t } from "@/lib/messages";
import { safeRegion } from "@/lib/titles/providers";
import { signOut } from "./actions";
import { myServiceIds, notificationPrefs, regionProviders, shareLink } from "./data";
import { LegacySettingsHash } from "./legacy-hash";
import type { Prefs } from "./notifications";
import { conversationsEnabled } from "@/lib/flags";

export const metadata: Metadata = { title: "Settings · Good Word" };

/** "Netflix, Hulu, and 2 more"; just a count if TMDB didn't say their names. */
function servicesValue(picked: number[], names: Map<number, string>): string {
  if (picked.length === 0) return t("settings.servicesNone");
  const known = picked.map((id) => names.get(id)).filter((name): name is string => Boolean(name));
  if (known.length < picked.length) return t("settings.servicesCount", { count: picked.length });
  if (known.length === 1) return known[0];
  if (known.length === 2) return t("settings.servicesTwo", { a: known[0], b: known[1] });
  return t("settings.servicesMore", { a: known[0], b: known[1], count: known.length - 2 });
}

function notificationsValue(prefs: Prefs): string {
  // The mention email switch is hidden while conversations are (PRD v1.14.0).
  const shown = Object.entries(prefs)
    .filter(([pref]) => conversationsEnabled || pref !== "mention_email")
    .map(([, on]) => on);
  const on = shown.filter(Boolean).length;
  return on === 0 ? t("settings.notificationsOff") : on === shown.length ? t("settings.notificationsAll") : t("settings.notificationsSome");
}

// Settings (PRD F11, DS 5.16, v1.10.0): an index, like a phone's. Your
// profile first, then a row for each page, each saying what's set, then
// Sign out on its own.
export default async function SettingsPage() {
  const { user, profile } = await requireOnboardedUser("/you/settings");
  const region = safeRegion(profile.region);
  const [prefs, picked, providers, share] = await Promise.all([
    notificationPrefs(user.id),
    myServiceIds(user.id, region),
    regionProviders(region),
    shareLink(user.id),
  ]);
  const names = new Map(providers.map((p) => [p.id, p.name]));

  return (
    <SubPage trail={underMyRecs()} title={t("settings.title")}>
      <LegacySettingsHash />
      <SettingsGroup id="profile">
        <SettingsRow
          href="/you/settings/profile"
          label={profile.display_name}
          description={t("settings.profileRow")}
          leading={<Avatar person={{ id: user.id, name: profile.display_name }} size={56} decorative />}
        />
      </SettingsGroup>
      <SettingsGroup id="preferences" heading={t("settings.preferencesHeading")}>
        <SettingsRow href="/you/settings/services" icon="whereToWatch" label={t("settings.servicesHeading")} value={servicesValue(picked, names)} />
        <SettingsRow href="/you/settings/notifications" icon="activity" label={t("settings.notificationsHeading")} value={notificationsValue(prefs)} />
      </SettingsGroup>
      <SettingsGroup id="privacy" heading={t("settings.privacyHeading")}>
        <SettingsRow href="/you/settings/sharing" icon="copyLink" label={t("settings.shareHeading")} value={share.enabled ? t("common.on") : t("common.off")} />
      </SettingsGroup>
      <SettingsGroup id="account" heading={t("settings.accountHeading")}>
        <SettingsRow href="/you/settings/account" icon="you" label={t("settings.accountTitle")} value={user.email} />
        <SettingsRow href="/you/help" icon="help" label={t("you.helpLink")} />
        {/* The first-run tour, again (PRD F10, F11, v1.11.0). */}
        <SettingsRow href="/home?tour=1" icon="replay" label={t("tour.replay")} />
      </SettingsGroup>
      <form action={signOut}>
        <Button type="submit" variant="secondary" size="lg" icon="signOut" className="w-full md:w-auto">
          {t("settings.signOut")}
        </Button>
      </form>
    </SubPage>
  );
}
