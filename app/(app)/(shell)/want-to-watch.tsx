"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Title } from "@/components/domain/types";
import { WantToWatchToggle } from "@/components/domain/want-to-watch-toggle";
import { useToast } from "@/components/ui/toast";
import { addToWantToWatch, removeFromWantToWatch } from "@/lib/want-to-watch/actions";
import { t } from "@/lib/messages";

// Your Want to watch (PRD F17), changed optimistically everywhere at once:
// a pending change overrides the server's list until its write lands (and
// the refreshed list takes over) or fails (it reverts, with Retry, DS 5.10).
// Each change toasts with Undo. `available` is false until the database has
// Want to watch; every entry point hides then.

type WantToWatchValue = {
  available: boolean;
  has: (title: Title) => boolean;
  /** Adds the title, or takes it off. */
  set: (title: Title, on: boolean) => void;
};

const WantToWatchContext = createContext<WantToWatchValue>({ available: false, has: () => false, set: () => {} });

export function WantToWatchProvider({ keys, children }: { keys: string[] | null; children: ReactNode }) {
  const { showToast } = useToast();
  const saved = useMemo(() => new Set(keys ?? []), [keys]);
  const [pending, setPending] = useState<Record<string, boolean>>({});

  const has = useCallback((title: Title) => pending[title.id] ?? saved.has(title.id), [pending, saved]);

  const set = useCallback(
    function set(title: Title, on: boolean) {
      if (!title.tmdbId) return;
      const ref = { type: title.type, tmdbId: title.tmdbId };
      setPending((p) => ({ ...p, [title.id]: on }));
      (on ? addToWantToWatch(ref) : removeFromWantToWatch(ref))
        .catch(() => ({ ok: false as const, error: "failed" as const }))
        .then((result) => {
          setPending((p) => {
            const next = { ...p };
            delete next[title.id];
            return next;
          });
          if (result.ok) {
            showToast({
              message: t(on ? "wantToWatch.added" : "wantToWatch.removed", { title: title.name }),
              action: { label: t("common.undo"), onAction: () => set(title, !on) },
            });
          } else {
            showToast({ message: t("wantToWatch.didntSave"), action: { label: t("common.retry"), onAction: () => set(title, on) } });
          }
        });
    },
    [showToast],
  );

  const value = useMemo(() => ({ available: keys !== null, has, set }), [keys, has, set]);
  return <WantToWatchContext.Provider value={value}>{children}</WantToWatchContext.Provider>;
}

export const useWantToWatch = () => useContext(WantToWatchContext);

/** The toggle, wired to your Want to watch; hidden until the database has it. */
export function WantToWatchButton({ title, look }: { title: Title; look: "card" | "block" }) {
  const { available, has, set } = useWantToWatch();
  if (!available || !title.tmdbId) return null;
  const on = has(title);
  return <WantToWatchToggle on={on} onToggle={() => set(title, !on)} titleName={title.name} look={look} />;
}
