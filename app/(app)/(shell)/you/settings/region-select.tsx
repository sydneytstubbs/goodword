"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { fieldBase } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { t } from "@/lib/messages";
import { saveRegion } from "./actions";

// Your region (PRD F1), on Settings › Streaming services: it decides which
// services there are to pick, and where to watch. It saves as soon as it's
// picked and rolls back with Retry if the save fails (DS 5.16).
export function RegionSelect({ region: initialRegion, regions }: { region: string; regions: Array<{ code: string; name: string }> }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [region, setRegion] = useState(initialRegion);
  const id = useId();

  const change = async (next: string, previous: string) => {
    setRegion(next);
    const ok = await saveRegion(next).catch(() => false);
    if (ok) {
      showToast({ message: t("settings.regionSaved") });
      // The services below are the new region's.
      router.refresh();
      return;
    }
    setRegion(previous);
    showToast({ message: t("settings.didntSave"), action: { label: t("common.retry"), onAction: () => change(next, previous) } });
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-label text-default">
        {t("settings.region")}
      </label>
      <select
        id={id}
        value={region}
        aria-describedby={`${id}-hint`}
        onChange={(e) => change(e.target.value, region)}
        className={cn(fieldBase, "h-11 px-3")}
      >
        {regions.map((r) => (
          <option key={r.code} value={r.code}>
            {r.name}
          </option>
        ))}
      </select>
      <p id={`${id}-hint`} className="text-caption text-muted">
        {t("settings.regionHint")}
      </p>
    </div>
  );
}
