import { SubPageSkeleton } from "@/components/domain/sub-page";

// Settings while it loads: the profile row and the groups of rows.
export default function SettingsLoading() {
  return <SubPageSkeleton blocks={4} />;
}
