import { Button } from "@/components/ui/button";
import { backfillStatus, BACKFILL_BATCH } from "@/lib/title-facts/backfill";
import { t } from "@/lib/messages";
import { backfillTitleFacts } from "./actions";

// The one-time backfill for cast and title facts (PRD F16.12, open question
// 22): how many titles on lists still need them, and a button that does the
// next few. Safe to press again; titles already done are skipped.
export async function TitleFactsBackfill() {
  const status = await backfillStatus().catch(() => null);
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-title-m text-default">{t("metrics.titleFacts")}</h2>
      {status ? (
        <p className="text-body text-default">
          {t("metrics.titleFactsStatus", { onLists: status.onLists, withFacts: status.withFacts, waiting: status.waiting })}
        </p>
      ) : (
        <p role="alert" className="text-body text-danger">
          {t("metrics.titleFactsFailed")}
        </p>
      )}
      {status && status.waiting > 0 && (
        <form action={backfillTitleFacts}>
          <Button type="submit" variant="secondary">
            {t("metrics.titleFactsRun", { count: Math.min(BACKFILL_BATCH, status.waiting) })}
          </Button>
        </form>
      )}
    </section>
  );
}
