import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";
import { Breadcrumbs, type Crumb } from "../ui/breadcrumbs";
import { Skeleton, SkeletonRegion } from "../ui/skeleton";

// A page below a tab (PRD 6.2): breadcrumbs right under the header, then the
// page's title and an optional intro, then its sections, in the reading
// column. Settings and its pages, Friends, Help, Add recs, and Add use it.

const gaps = { 6: "gap-6", 8: "gap-8", 12: "gap-12" } as const;

export function SubPage({
  trail,
  title,
  intro,
  gap = 8,
  heading,
  children,
}: {
  /** From Home down to the page above this one. */
  trail: Crumb[];
  title: string;
  intro?: string;
  /** In place of the plain title (and intro): the Add page's poster-first heading. It must hold the page's h1. */
  heading?: ReactNode;
  /** Space between the page's sections. */
  gap?: keyof typeof gaps;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-reading flex-col gap-2 px-4 pt-2 pb-12">
      <Breadcrumbs trail={trail} current={title} />
      <div className={cn("flex flex-col", gaps[gap])}>
        {heading ?? (
          <div className="flex flex-col gap-2">
            <h1 className="text-title-l text-default">{title}</h1>
            {intro && <p className="text-body text-muted">{intro}</p>}
          </div>
        )}
        {children}
      </div>
    </main>
  );
}

/** A sub-page while it loads: the breadcrumb, the title, and blocks where its sections go (DS 4.1.17). */
export function SubPageSkeleton({ blocks = 3, label }: { blocks?: number; /** What's loading, for screen readers; "Loading" by default. */ label?: string }) {
  return (
    <main className="mx-auto w-full max-w-reading px-4 pt-2 pb-12">
      <SkeletonRegion label={label ?? t("common.loading")} className="flex flex-col gap-2">
        <Skeleton className="h-11 w-28 rounded-control" />
        <div className="flex flex-col gap-8">
          <Skeleton className="h-9 w-1/2 rounded-control" />
          {Array.from({ length: blocks }, (_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-card" />
          ))}
        </div>
      </SkeletonRegion>
    </main>
  );
}
