import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { t } from "@/lib/messages";

// The Add page for a title while it loads: the breadcrumb, the heading, the
// note, who sees it, and the buttons, in their places.
export default function AddTitleLoading() {
  return (
    <main className="mx-auto w-full max-w-reading px-4 pt-2 pb-12">
      <SkeletonRegion label={t("common.loading")} className="flex flex-col gap-2">
        <Skeleton className="h-11 w-24 rounded-control" />
        <div className="flex flex-col gap-6">
          <div className="flex items-end gap-4">
            <Skeleton className="aspect-2/3 w-32 rounded-poster" />
            <div className="flex flex-1 flex-col gap-2 pb-1">
              <Skeleton className="h-8 w-3/4 rounded-control" />
              <Skeleton className="h-4 w-12 rounded-control" />
            </div>
          </div>
          <Skeleton className="h-28 w-full rounded-control" />
          <Skeleton className="h-16 w-full rounded-control" />
          <Skeleton className="h-12 w-full rounded-control" />
        </div>
      </SkeletonRegion>
    </main>
  );
}
