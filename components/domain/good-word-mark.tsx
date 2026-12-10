import { cn } from "@/lib/cn";

// The good word mark (BRAND.md 4.2, DS 4.2.2): the monogram, a serif opening
// quotation mark on cobalt, at the size of an avatar. It marks a friend's note
// as a good word so it never reads as a comment. Decorative: the words beside
// it say whose good word it is.

export function GoodWordMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex size-8 shrink-0 justify-center overflow-hidden rounded-control bg-action text-on-action select-none", className)}
    >
      {/* The glyph sits high in its em box; drop it to the optical center. */}
      <span className="pt-4 text-title-l-step">“</span>
    </span>
  );
}
