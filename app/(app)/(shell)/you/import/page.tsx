import type { Metadata } from "next";
import { SubPage } from "@/components/domain/sub-page";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underMyRecs } from "@/lib/breadcrumbs";
import { friendCount } from "@/lib/friends/queries";
import { groupsEnabled } from "@/lib/flags";
import { listMyGroups } from "@/lib/groups/queries";
import { t } from "@/lib/messages";
import { AddRecsForm } from "./add-recs-form";

export const metadata: Metadata = { title: `${t("importRecs.title")} · Good Word` };

// Add recs (PRD F15.1): turn a list you already have into recs.
export default async function AddRecsPage() {
  const { user } = await requireOnboardedUser("/you/import");
  // With groups off, friends are the only audience (PRD F16.7).
  const groups = groupsEnabled ? await listMyGroups(user.id) : [];
  // Friends are an audience (PRD F16.2).
  const friends = { count: await friendCount(user.id) };
  return (
    <SubPage trail={underMyRecs()} title={t("importRecs.title")} intro={t("importRecs.intro")} gap={6}>
      <AddRecsForm
        groups={groups.map((g) => ({ id: g.id, name: g.name, memberCount: g.members.length }))}
        peopleIn={Object.fromEntries(groups.map((g) => [g.id, g.members.map((m) => m.id)]))}
        friends={friends}
      />
    </SubPage>
  );
}
