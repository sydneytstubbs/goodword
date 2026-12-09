"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { nameList } from "@/lib/format";
import { t } from "@/lib/messages";
import { peopleTone, toneBg } from "@/lib/people-color";

// Avatar and avatar stack (DESIGN-SYSTEM.md 4.1.10): the person's photo, or
// initials on a people tone assigned from the user id. Photos come from
// AvatarPhotosProvider, which looks up everyone on screen in one batch; with
// no provider (the styleguide, the marketing page) it's always initials.

export type Person = { id: string; name: string };
export type AvatarSize = 24 | 32 | 40 | 56 | 80;

const sizes: Record<AvatarSize, string> = {
  24: "size-6 text-caption font-semibold",
  32: "size-8 text-label font-semibold",
  40: "size-10 text-heading",
  56: "size-14 text-title-m",
  80: "size-20 text-title-m",
};

// The "+N" overflow chip matches the avatar height.
const heights: Record<AvatarSize, string> = {
  24: "h-6 min-w-6",
  32: "h-8 min-w-8",
  40: "h-10 min-w-10",
  56: "h-14 min-w-14",
  80: "h-20 min-w-20",
};

// Stack overlap is 25% of the avatar size.
const overlap: Record<AvatarSize, string> = {
  24: "-ms-1.5",
  32: "-ms-2",
  40: "-ms-2.5",
  56: "-ms-3.5",
  80: "-ms-5",
};

/** Photo URLs by user id: a URL, null for none, or missing while it's looked up. */
type Photos = { urls: Record<string, string | null>; request: (id: string) => void };

const PhotosContext = createContext<Photos | null>(null);

/**
 * Looks up photos for the avatars on screen, batched per render, each id
 * once. `seed` starts it with ones already known (yours); `load` answers a
 * batch with the ids that have a photo.
 */
export function AvatarPhotosProvider({
  load,
  seed,
  children,
}: {
  load: (ids: string[]) => Promise<Record<string, string>>;
  seed: Record<string, string | null>;
  children: ReactNode;
}) {
  const [urls, setUrls] = useState(seed);
  const asked = useRef(new Set(Object.keys(seed)));
  const queue = useRef<string[]>([]);

  // A change of your own photo arrives as a new seed.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrls((u) => ({ ...u, ...seed }));
  }, [seed]);

  const request = useCallback(
    (id: string) => {
      if (asked.current.has(id)) return;
      asked.current.add(id);
      queue.current.push(id);
      if (queue.current.length > 1) return;
      queueMicrotask(() => {
        const ids = queue.current;
        queue.current = [];
        load(ids)
          .then((found) => setUrls((u) => ({ ...u, ...Object.fromEntries(ids.map((i) => [i, found[i] ?? null])) })))
          .catch(() => ids.forEach((i) => asked.current.delete(i)));
      });
    },
    [load],
  );

  const value = useMemo(() => ({ urls, request }), [urls, request]);
  return <PhotosContext.Provider value={value}>{children}</PhotosContext.Provider>;
}

function usePhoto(id: string): string | null {
  const photos = useContext(PhotosContext);
  const request = photos?.request;
  useEffect(() => request?.(id), [request, id]);
  return photos?.urls[id] ?? null;
}

function initial(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase("en") ?? "";
}

export function Avatar({
  person,
  size = 32,
  decorative = false,
  edge = true,
  className,
}: {
  person: Person;
  size?: AvatarSize;
  /** Hide from assistive tech when the name is written next to it. */
  decorative?: boolean;
  /** The dark-theme poster-edge ring (3.1.3). Stacks use their own separating ring. */
  edge?: boolean;
  className?: string;
}) {
  const photo = usePhoto(person.id);
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : person.name}
      aria-hidden={decorative || undefined}
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-pill text-on-people select-none",
        edge && "dark:ring-1 dark:ring-poster-edge",
        toneBg[peopleTone(person.id)],
        sizes[size],
        className,
      )}
    >
      {initial(person.name)}
      {photo && failed !== photo && (
        // A small square photo from our own storage; next/image would add nothing.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" loading="lazy" decoding="async" onError={() => setFailed(photo)} className="absolute inset-0 size-full object-cover" />
      )}
    </span>
  );
}

export function AvatarStack({
  people,
  size = 24,
  max = 3,
  ring = "surface",
  className,
}: {
  people: Person[];
  size?: AvatarSize;
  max?: number;
  /** The background the stack sits on, used for the 2px separating ring. */
  ring?: "surface" | "surface-raised";
  className?: string;
}) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  const label = nameList(people.map((p) => p.name));
  return (
    <span role="img" aria-label={label} className={cn("inline-flex items-center", className)}>
      {shown.map((person, i) => (
        <Avatar
          key={person.id}
          person={person}
          size={size}
          decorative
          edge={false}
          className={cn("ring-2", ring === "surface" ? "ring-surface" : "ring-surface-raised", i > 0 && overlap[size])}
        />
      ))}
      {extra > 0 && (
        <span
          aria-hidden="true"
          className={cn(
            "inline-grid shrink-0 place-items-center rounded-pill bg-surface-sunken px-1 text-caption font-medium text-muted tabular-nums ring-2",
            ring === "surface" ? "ring-surface" : "ring-surface-raised",
            heights[size],
            overlap[size],
          )}
        >
          {t("people.overflow", { count: extra })}
        </span>
      )}
    </span>
  );
}
