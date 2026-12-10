import { SubPageSkeleton } from "@/components/domain/sub-page";
import { t } from "@/lib/messages";

// Friends while it loads: the title, the link card, and the people.
export default function FriendsLoading() {
  return <SubPageSkeleton blocks={2} label={t("friends.loading")} />;
}
