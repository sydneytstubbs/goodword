"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ActivityBell } from "@/components/domain/app-bars";
import { Wordmark } from "@/components/domain/wordmark";
import { cn } from "@/lib/cn";
import { isConversationPath } from "@/lib/conversations/paths";
import { isImportDeckPath } from "@/lib/import/paths";
import { t } from "@/lib/messages";
import { useActivityCount } from "./activity-count";
import { OfflineBanner } from "./offline-banner";
import { QueuedGoodWords } from "./queued-good-words";

// The page frame below 1024px (PRD 6.2, DS 4.2.8): the header with the
// wordmark (and, on Home, the tagline under it) and the Activity bell, and room for the tab bar. The conversation
// screen has its own compact header and composer instead, like a messaging
// screen, so it gets neither; nor does the review deck, with its action bar.
// The title page keeps the tab bar but has no header: its poster runs to the
// top, with Back floating on it (DS 5.7, v3.6.0).
const TITLE_PAGE = /^\/title\/(?:movie|tv)\/\d+$/;

export function ShellChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { count } = useActivityCount();
  const immersive = isConversationPath(pathname) || isImportDeckPath(pathname);
  const headerless = immersive || TITLE_PAGE.test(pathname);

  return (
    <div className={cn("lg:ps-rail lg:pb-0", !immersive && "pb-tabbar-safe")}>
      {!headerless && (
        <header className="flex min-h-14 items-center justify-between gap-3 py-2 ps-4 pe-2 lg:hidden">
          <div className="flex min-w-0 flex-col">
            <NextLink href="/home" aria-label={t("wordmark.name")} className="self-start">
              <Wordmark />
            </NextLink>
            {/* Home says what Good Word is, under its name (v3.9.0). */}
            {pathname === "/home" && <p className="text-caption text-muted">{t("home.tagline")}</p>}
          </div>
          <ActivityBell count={count} />
        </header>
      )}
      {/* The title page's poster starts at the very top, on desktop too. */}
      <div className={cn(!headerless && "lg:pt-8")}>
        {!immersive && <OfflineBanner />}
        {!immersive && <QueuedGoodWords />}
        {children}
      </div>
    </div>
  );
}
