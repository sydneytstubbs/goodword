import type { Metadata } from "next";
import { SubPage } from "@/components/domain/sub-page";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underSettings } from "@/lib/breadcrumbs";
import { t } from "@/lib/messages";
import { ownProfileImages } from "@/lib/profile-images/queries";
import { NameForm } from "../name-form";
import { ProfileImages } from "./profile-images";

export const metadata: Metadata = { title: "Profile · Good Word" };

// Settings › Profile (PRD F1, DS 5.16): how friends see you. Your photo, your
// cover photo, and your name.
export default async function ProfileSettingsPage() {
  const { user, profile } = await requireOnboardedUser("/you/settings/profile");
  const { avatar, cover } = await ownProfileImages(user.id);
  return (
    <SubPage trail={underSettings()} title={t("settings.profileTitle")} gap={8}>
      <ProfileImages person={{ id: user.id, name: profile.display_name }} avatar={avatar} cover={cover} />
      <section aria-labelledby="name-heading" className="flex flex-col gap-3">
        <h2 id="name-heading" className="text-title-m text-default">
          {t("settings.name")}
        </h2>
        <NameForm name={profile.display_name} />
      </section>
    </SubPage>
  );
}
