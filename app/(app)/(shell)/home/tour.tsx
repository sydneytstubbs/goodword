"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { TourSheet } from "@/components/domain/tour-sheet";
import { finishTour } from "@/lib/tour/actions";
import { useAdd } from "../add-provider";

// The first-run tour on Home (PRD F10, v1.11.0): opens by itself once for a
// new account, and whenever the URL says ?tour=1 (Settings' Replay the tour).
// Ending it any way records it as seen; a failed save only means it may
// open once more, so it fails quietly.
export function Tour({ due }: { due: boolean }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { addLink } = useAdd();
  const asked = searchParams.get("tour") === "1";
  const [dismissed, setDismissed] = useState(false);
  const open = !dismissed && (due || asked);
  const add = addLink({ entryPoint: "tour" });

  function done() {
    setDismissed(true);
    void finishTour().catch(() => false);
    if (asked) {
      const params = new URLSearchParams(searchParams);
      params.delete("tour");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
  }

  return (
    <TourSheet
      // A replay starts from the first card.
      key={asked ? "replay" : "first"}
      open={open}
      onDone={done}
      addHref={add.href}
      onAdd={() => {
        done();
        add.onClick();
      }}
    />
  );
}
