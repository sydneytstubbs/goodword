import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddTitleHeading } from "@/components/domain/confirm-good-word";
import { SubPage } from "@/components/domain/sub-page";
import { requireOnboardedUser } from "@/lib/auth/session";
import { underAdd } from "@/lib/breadcrumbs";
import { searchAnnotations } from "@/lib/good-words/queries";
import { loadTitle, parseTitleParams } from "../../../title/[type]/[tmdbId]/title-params";
import { TitleUnavailable } from "../../../title/[type]/[tmdbId]/title-unavailable";
import { AddTitle } from "./add-title";

export const metadata: Metadata = { title: "Add · Good Word" };

// Your good word for one title (PRD F4, DS 5.4, v1.10.0): the poster, the
// note, who sees it, and Add to My Recs. If it's already in your Recs, the
// same page edits it.
export default async function AddTitlePage({ params }: PageProps<"/add/[type]/[tmdbId]">) {
  const raw = await params;
  const { user } = await requireOnboardedUser(`/add/${raw.type}/${raw.tmdbId}`);
  const parsed = parseTitleParams(raw);
  if (!parsed) notFound();
  const result = await loadTitle(parsed.type, parsed.tmdbId);
  if ("failed" in result) return <TitleUnavailable />;
  if (!result.title) notFound();
  const title = result.title;
  // Your good word as the server has it; the page lays pending changes over it.
  const { mine } = await searchAnnotations([title], user.id);

  return (
    <SubPage trail={underAdd()} title={title.name} heading={<AddTitleHeading title={title} />} gap={6}>
      <AddTitle title={title} serverMine={mine[title.id] ?? null} />
    </SubPage>
  );
}
