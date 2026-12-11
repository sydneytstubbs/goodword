import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Poster } from "@/components/domain/poster";
import { titleMeta } from "@/components/domain/title-meta";
import { Wordmark } from "@/components/domain/wordmark";
import { LAYOUT_LIST_CLASS, parseLayout } from "@/lib/layout-mode";
import { t } from "@/lib/messages";
import { SharedLayoutToggle } from "./layout-toggle";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordToTitle, type TitleRecord } from "@/lib/tmdb/normalize";

// A shared list (PRD F9, J7): read-only, for anyone with the link. The
// owner's name and their own good words (poster, title, year, their note),
// newest first, and a small "Made with Good Word" link. Never groups, other
// people, or other people's notes. noindex, and no analytics beyond the view
// count the database keeps for the owner. A link that's off or reset is a
// plain 404.

export const metadata: Metadata = { title: "Good Word", robots: { index: false, follow: false } };

type Row = { owner_name: string; title: (Omit<TitleRecord, "overview" | "original_title"> & { tmdb_id: number | null }) | null; note: string | null };

export default async function SharedListPage({ params, searchParams }: PageProps<"/s/[token]">) {
  const { token } = await params;
  const layoutParam = (await searchParams).layout;
  // Grid, Cards, or Single (DS 4.1.25); Cards by default.
  const mode = parseLayout(typeof layoutParam === "string" ? layoutParam : null) ?? "cards";
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) notFound();
  const { data, error } = await createAdminClient().rpc("shared_shelf", { p_token: token });
  if (error) throw new Error("shared list didn't load");
  const rows = (data ?? []) as Row[];
  if (rows.length === 0) notFound();
  const name = rows[0].owner_name;
  const items = rows.flatMap((row) => (row.title?.tmdb_id ? [{ title: recordToTitle(row.title), note: row.note }] : []));

  return (
    <div className="mx-auto flex w-full max-w-content flex-col gap-8 px-4 py-8 md:py-12">
      <header>
        <Wordmark />
      </header>
      <main id="main" className="flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-display-m text-default">{t("share.title", { name })}</h1>
          {items.length > 0 && <SharedLayoutToggle value={mode} />}
        </div>
        {items.length === 0 ? (
          <p className="text-body text-muted">{t("share.empty", { name })}</p>
        ) : (
          <ul className={LAYOUT_LIST_CLASS[mode]}>
            {items.map(({ title, note }) => (
              <li key={title.id} className="flex flex-col gap-2.5">
                {/* Grid is posters only, so the poster carries the title's name (DS 4.1.25). */}
                <Poster title={title} alt={mode === "grid" ? title.name : undefined} />
                {mode !== "grid" && (
                  <>
                    <span className="flex flex-col gap-1">
                      <span className="line-clamp-2 text-card-title text-default">{title.name}</span>
                      <span className="text-caption text-muted">{titleMeta(title)}</span>
                    </span>
                    {note && <span className="text-caption text-muted">“{note}”</span>}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
      <footer className="border-t border-subtle pt-6">
        <NextLink href="/" className="inline-flex min-h-target items-center rounded-control text-caption text-muted underline-offset-4 hover:underline">
          {t("share.madeWith")}
        </NextLink>
      </footer>
    </div>
  );
}
