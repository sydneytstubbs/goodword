import type { Metadata } from "next";
import { SubPage } from "@/components/domain/sub-page";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underSettings } from "@/lib/breadcrumbs";
import { t } from "@/lib/messages";
import { siteOrigin } from "@/lib/origin";
import { shareLink } from "../data";
import { ShareList } from "../share-list";
import { FriendsOfFriendsSwitch } from "../friends-of-friends";
import { friendsOfFriendsSetting } from "@/lib/friends/queries";

export const metadata: Metadata = { title: "Share my Recs · Good Word" };

// Settings › Share my Recs (PRD F9): a read-only link to your good words, off
// by default; then whether friends of friends may see your Recs (F16.13).
export default async function SharingSettingsPage() {
  const { user } = await requireOnboardedUser("/you/settings/sharing");
  const [share, origin, fof] = await Promise.all([shareLink(user.id), siteOrigin(), friendsOfFriendsSetting(user.id)]);
  return (
    <SubPage trail={underSettings()} title={t("settings.shareHeading")} intro={t("settings.shareIntro")}>
      <ShareList origin={origin} initial={share} />
      {/* Friends of friends (PRD F16.13, v1.17.0), once the database has it. */}
      {fof !== undefined && (
        <div className="mt-10">
          <FriendsOfFriendsSwitch initial={fof} />
        </div>
      )}
    </SubPage>
  );
}
