"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { accentToTone } from "@/lib/genre-accent";
import { toneBg } from "@/lib/people-color";
import { heroSrcSet, posterSrc, posterSrcSet } from "@/lib/tmdb/images";
import { titleMeta } from "./title-meta";
import type { Title } from "./types";

// Poster (DESIGN-SYSTEM.md 4.2.1): 2:3, never shifts layout, an inset
// hairline edge so light posters don't bleed into the page. Falls back to a
// typographic poster in the title's genre tone when there's no image or it fails.

export type PosterSize = "row" | "activity" | "confirm" | "grid" | "detail" | "feature" | "hero";

const sizes: Record<PosterSize, string> = {
  row: "w-12",
  activity: "w-16",
  // The confirm step of Add (DS 5.4).
  confirm: "w-32",
  grid: "w-full",
  detail: "w-full max-w-80",
  // Home cards: the column's full width, flush (DS 4.2.1, v3.6.1).
  feature: "w-full",
  // The title page: the full width of the screen (beside the rail on desktop), flush (DS 4.2.1, v3.6.0).
  hero: "w-full",
};

// Rendered widths, so the browser picks w154 for rows, w342 for grid cards,
// w500 for detail, and up to w780 for Home cards from the srcset (DS 9).
const renderedWidths: Record<PosterSize, string> = {
  row: "48px",
  activity: "64px",
  confirm: "128px",
  grid: "(min-width: 768px) 240px, 50vw",
  detail: "320px",
  // Home's column is at most 65ch, about 640px.
  feature: "(min-width: 640px) 640px, 100vw",
  hero: "(min-width: 1024px) calc(100vw - 240px), 100vw",
};

export function Poster({
  title,
  size = "grid",
  alt,
  loading = false,
  eager = false,
  className,
}: {
  title: Pick<Title, "name" | "year" | "type" | "accent" | "posterPath" | "posterUrl">;
  size?: PosterSize;
  /** "Title (year)", or omit when the title is written right next to the poster. */
  alt?: string;
  /** Still fetching the title: a sunken placeholder. */
  loading?: boolean;
  /** Only the first row of posters loads eagerly (DS 9). */
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const small = size === "row" || size === "activity";
  // Full-width posters sit flush: no radius, shadow, or edge ring.
  const flush = size === "hero" || size === "feature";
  const src = title.posterPath ? posterSrc(title.posterPath) : title.posterUrl;
  const showImage = src && !failed;

  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      className={cn(
        "@container relative aspect-2/3 shrink-0 overflow-hidden",
        !flush && "rounded-poster shadow-sm fc-edge",
        !flush &&
          "after:pointer-events-none after:absolute after:inset-0 after:rounded-poster after:ring-1 after:ring-poster-edge after:ring-inset",
        loading ? "bg-surface-sunken motion-ok:animate-pulse" : !showImage && toneBg[accentToTone(title.accent)],
        sizes[size],
        className,
      )}
    >
      {!loading && showImage && (
        // TMDB serves its own size variants via srcset (DS 9), so next/image isn't needed here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          srcSet={title.posterPath ? (size === "hero" ? heroSrcSet(title.posterPath) : posterSrcSet(title.posterPath)) : undefined}
          sizes={title.posterPath ? renderedWidths[size] : undefined}
          alt=""
          width={342}
          height={513}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          // An image that failed before hydration never fires onError.
          ref={(img) => {
            if (img?.complete && img.currentSrc && img.naturalWidth === 0) setFailed(true);
          }}
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {!loading && !showImage && (
        <div aria-hidden="true" className="absolute inset-0 flex flex-col text-on-people">
          {small ? (
            <span className="m-auto text-poster-initial">{Array.from(title.name)[0]}</span>
          ) : (
            // Title sits at the bottom, so a "New" badge on the top-left corner never covers it.
            <div className="flex h-full flex-col justify-end gap-2 p-3">
              <span className="line-clamp-3 text-poster-title wrap-break-word">{title.name}</span>
              <span className="text-caption">{titleMeta(title)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
