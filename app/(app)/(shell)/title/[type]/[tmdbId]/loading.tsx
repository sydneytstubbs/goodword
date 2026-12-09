import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { t } from "@/lib/messages";

// Matches the title page's shapes (DS 4.1.17, 5.7): the full-bleed poster,
// the title, the count, the vouch button, and the overview.
export default function TitleLoading() {
  return (
    <main className="w-full pb-12">
      <SkeletonRegion label={t("titleDetail.loading")} className="flex flex-col">
        <Skeleton className="aspect-2/3 w-full" />
        <div className="mx-auto flex w-full max-w-title-page flex-col gap-4 px-4 pt-5">
          <Skeleton className="h-12 w-3/4 rounded-control" />
          <Skeleton className="h-4 w-1/2 rounded-control" />
          <Skeleton className="h-12 w-full rounded-pill" />
          <Skeleton className="h-4 w-full rounded-control" />
          <Skeleton className="h-4 w-5/6 rounded-control" />
        </div>
      </SkeletonRegion>
    </main>
  );
}
