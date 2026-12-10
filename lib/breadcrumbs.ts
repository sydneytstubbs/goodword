import type { Crumb } from "@/components/ui/breadcrumbs";
import { t } from "@/lib/messages";

// Where each page below a tab sits (PRD 6.2, DS 4.1.23): one path per page,
// starting at Home, even where a page is reachable from several places.

const home = (): Crumb => ({ label: t("nav.home"), href: "/home" });
const myRecs = (): Crumb => ({ label: t("nav.you"), href: "/you" });
const settings = (): Crumb => ({ label: t("settings.title"), href: "/you/settings" });
const add = (): Crumb => ({ label: t("add.crumb"), href: "/add" });

/** The trail to a page under My Recs: Settings, Friends, Help, Add recs, and Add. */
export const underMyRecs = (): Crumb[] => [home(), myRecs()];

/** The trail to one of Settings' pages. */
export const underSettings = (): Crumb[] => [home(), myRecs(), settings()];

/** The trail to a title's page in Add. */
export const underAdd = (): Crumb[] => [home(), myRecs(), add()];
