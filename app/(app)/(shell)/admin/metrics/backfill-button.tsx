"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/messages";

// The backfill's submit button: each title takes a few seconds (TMDB,
// Wikipedia, and one model call), so while a batch runs it shows a spinner
// and says so, instead of looking like nothing happened.
export function BackfillButton({ count }: { count: number }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-col gap-2">
      <Button type="submit" variant="secondary" loading={pending} className="w-fit">
        {t("metrics.titleFactsRun", { count })}
      </Button>
      <p aria-live="polite" className="text-caption text-muted">
        {pending ? t("metrics.titleFactsRunning") : ""}
      </p>
    </div>
  );
}
