import { Skeleton } from "@/components/ui/skeleton";
import { ListSkeleton } from "../list/list-cards";

// Matches My Recs: the header (photo, name), the list's title, then 6 cards (PRD F5.7).
export default function MyRecsLoading() {
  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-10 px-4 py-8">
      <div className="flex flex-col items-center gap-3 pt-2">
        <Skeleton className="size-20 rounded-pill" />
        <Skeleton className="h-8 w-1/3 rounded-control" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-1/2 rounded-control" />
        <ListSkeleton />
      </div>
    </main>
  );
}
