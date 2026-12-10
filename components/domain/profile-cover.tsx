import { cn } from "@/lib/cn";

// A cover photo (PRD F1, DS 5.6, v3.10.0): the wide picture across the top of
// someone's Recs. Cropped at 3:1, shown at 4:1 from 768px. Decorative: the
// name under it says whose it is.
export function ProfileCover({ src, className }: { src: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a public storage image, already sized on upload
    <img
      src={src}
      alt=""
      decoding="async"
      className={cn("aspect-3/1 w-full rounded-card bg-surface-sunken object-cover md:aspect-4/1", className)}
    />
  );
}
