import type { Metadata } from "next";
import { SubPage } from "@/components/domain/sub-page";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underSettings } from "@/lib/breadcrumbs";
import { t } from "@/lib/messages";
import { regionOptions } from "@/lib/regions";
import { safeRegion } from "@/lib/titles/providers";
import { myServiceIds, regionProviders } from "../data";
import { RegionSelect } from "../region-select";
import { StreamingServices } from "../services";

export const metadata: Metadata = { title: "Streaming services · Good Word" };

// Settings › Streaming services (PRD F11, P1): your region first, since it
// decides which services there are, then the ones you have, which turn on
// "On my services" on every list.
export default async function ServicesSettingsPage() {
  const { user, profile } = await requireOnboardedUser("/you/settings/services");
  const region = safeRegion(profile.region);
  const [picked, providers] = await Promise.all([myServiceIds(user.id, region), regionProviders(region)]);
  return (
    <SubPage trail={underSettings()} title={t("settings.servicesHeading")} intro={t("settings.servicesIntro")} gap={8}>
      <RegionSelect region={profile.region} regions={regionOptions()} />
      <StreamingServices key={region} region={region} providers={providers} initial={picked} />
    </SubPage>
  );
}
