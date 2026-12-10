import type { Metadata } from "next";
import { SubPage } from "@/components/domain/sub-page";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underSettings } from "@/lib/breadcrumbs";
import { t } from "@/lib/messages";
import { notificationPrefs } from "../data";
import { NotificationSettings } from "../notifications";

export const metadata: Metadata = { title: "Notifications · Good Word" };

// Settings › Notifications (PRD F7.7): which emails you get. Email footers
// and the unsubscribe page link here.
export default async function NotificationSettingsPage() {
  const { user } = await requireOnboardedUser("/you/settings/notifications");
  return (
    <SubPage trail={underSettings()} title={t("settings.notificationsHeading")} intro={t("settings.notificationsIntro")}>
      <NotificationSettings initial={await notificationPrefs(user.id)} />
    </SubPage>
  );
}
