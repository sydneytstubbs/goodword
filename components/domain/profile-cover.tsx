import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// A cover photo (PRD F1, DS 5.6, v3.10.0): the wide picture across the top of
// someone's Recs. Cropped at 3:1, shown at 4:1 from 768px. Decorative: the
// name under it says whose it is, so no text ever sits on the picture.
// Without one (v3.11.0), the same band in `--surface-sunken`, so every
// profile has the same shape; `children` float on it (your own Add cover).
export function ProfileCover({ src, className, children }: { src: string | null; className?: string; children?: ReactNode }) {
  const shape = "aspect-3/1 w-full rounded-card bg-surface-sunken md:aspect-4/1";
  if (!src) {
    return (
      <div className={cn("relative", shape, className)}>
        {children}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a public storage image, already sized on upload
    <img src={src} alt="" decoding="async" className={cn(shape, "object-cover", className)} />
  );
}
