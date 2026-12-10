import type { Metadata } from "next";
import { SubPage } from "@/components/domain/sub-page";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underSettings } from "@/lib/breadcrumbs";
import { t } from "@/lib/messages";
import { siteOrigin } from "@/lib/origin";
import { shareLink } from "../data";
import { ShareList } from "../share-list";

export const metadata: Metadata = { title: "Share my Recs · Good Word" };

// Settings › Share my Recs (PRD F9): a read-only link to your good words, off
// by default.
export default async function SharingSettingsPage() {
  const { user } = await requireOnboardedUser("/you/settings/sharing");
  const [share, origin] = await Promise.all([shareLink(user.id), siteOrigin()]);
  return (
    <SubPage trail={underSettings()} title={t("settings.shareHeading")} intro={t("settings.shareIntro")}>
      <ShareList origin={origin} initial={share} />
    </SubPage>
  );
}
