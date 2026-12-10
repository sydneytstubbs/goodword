import type { Metadata } from "next";
import { SubPage } from "@/components/domain/sub-page";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underMyRecs } from "@/lib/breadcrumbs";
import { t } from "@/lib/messages";
import { AddSearch } from "./add-search";

export const metadata: Metadata = { title: "Add · Good Word" };

// Add (PRD F4, DS 5.4, v1.10.0): search for a title you recommend. Picking
// one opens its own page, where you write the note and pick who sees it.
export default async function AddPage() {
  await requireOnboardedUser("/add");
  return (
    <SubPage trail={underMyRecs()} title={t("add.title")} gap={6}>
      <AddSearch />
    </SubPage>
  );
}
