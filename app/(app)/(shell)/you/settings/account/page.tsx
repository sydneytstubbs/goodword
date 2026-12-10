import type { Metadata } from "next";
import { SubPage } from "@/components/domain/sub-page";
import { TextField } from "@/components/ui/text-field";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underSettings } from "@/lib/breadcrumbs";
import { t } from "@/lib/messages";
import { YourData } from "../your-data";

export const metadata: Metadata = { title: "Account · Good Word" };

// Settings › Account (PRD F1, F11): the address you sign in with, then your
// data: download it, or delete your account.
export default async function AccountSettingsPage() {
  const { user } = await requireOnboardedUser("/you/settings/account");
  return (
    <SubPage trail={underSettings()} title={t("settings.accountTitle")}>
      <TextField label={t("settings.email")} helper={t("settings.emailHint")} value={user.email ?? ""} readOnly type="email" />
      <section aria-labelledby="data-heading" className="flex flex-col gap-3">
        <h2 id="data-heading" className="text-title-m text-default">
          {t("settings.dataHeading")}
        </h2>
        <YourData />
      </section>
    </SubPage>
  );
}
