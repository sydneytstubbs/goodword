import { SubPageSkeleton } from "@/components/domain/sub-page";

// Add recs while it loads: the title and intro, then the text box (PRD F15.5).
export default function AddRecsLoading() {
  return <SubPageSkeleton blocks={2} />;
}
