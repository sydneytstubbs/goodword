import { Skeleton } from "@/components/ui/skeleton";
import { ListSkeleton } from "../list/list-cards";

// Matches My list: the header (avatar, name, two pills), then 6 cards (PRD F5.7).
export default function MyListLoading() {
  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-10 px-4 py-8">
      <div className="flex flex-col items-center gap-6">
        <Skeleton className="size-14 rounded-pill" />
        <Skeleton className="h-10 w-1/2 rounded-control" />
        <Skeleton className="h-12 w-full max-w-reading rounded-pill" />
      </div>
      <ListSkeleton />
    </main>
  );
}
