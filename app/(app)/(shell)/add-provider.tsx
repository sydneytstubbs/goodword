"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { GoodWordSource, Title } from "@/components/domain/types";
import { addHref, isAddPath } from "@/lib/add/paths";
import { track } from "@/lib/events/client";
import { useCaptureVisitSource, visitSource } from "./visit-source";

// Add (PRD F4, DS 5.4, v1.10.0) is a page: `/add` searches, and
// `/add/[type]/[tmdbId]` is your good word for one title. This provider is
// what the pages share across navigations: where Add was opened from (to
// measure it, and to go back there when you're done), the visit's source,
// and when Add opened. It also owns the ways in that aren't links: the `n`
// and `/` shortcuts and the weekend prompt's `?add=1`.

/** Where Add was opened from, for measurement (PRD 11.2). */
export type AddEntryPoint = "tab" | "rail" | "shortcut" | "title" | "search_row" | "join_prompt" | "empty_state" | "email" | "home_card" | "my_list" | "want_to_watch" | "tour" | "home_search";
export type AddOptions = { title?: Title; source?: GoodWordSource; entryPoint?: AddEntryPoint };

type AddContextValue = {
  /** Props for a link that opens Add: its href, and a click handler that notes where it was opened from. */
  addLink: (options?: AddOptions) => { href: string; onClick: () => void };
  /** Opens Add from code: a shortcut, or the vouch button, which is a toggle rather than a link. */
  openAdd: (options?: AddOptions) => void;
  /** Your good word's page, landing on its note or on who sees it (Edit note, Change who sees it). */
  editGoodWord: (title: Title, section: "note" | "audience") => void;
  /** How this visit to Add began, for the good word it makes (PRD 11.3), and when, for H3. */
  started: () => { source: GoodWordSource; openedAt: number };
  /** Leaves Add for wherever it was opened from, or My Recs if it was opened directly. */
  finish: () => void;
};
const AddContext = createContext<AddContextValue | null>(null);

export function useAdd(): AddContextValue {
  const value = useContext(AddContext);
  if (!value) throw new Error("useAdd must be used inside <AddProvider>");
  return value;
}

/** Each Add page's history entry carries how many steps it is from where Add was opened. */
type AddHistoryState = { gwAddDepth?: number } | null;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

export function AddProvider({ children }: { children: ReactNode }) {
  useCaptureVisitSource();
  const router = useRouter();
  const pathname = usePathname();
  const session = useRef<{ source: GoodWordSource; openedAt: number; inApp: boolean } | null>(null);
  // How many history entries the current Add page is from where Add was opened.
  const depth = useRef(0);

  // Count Add's pages as they're visited. A page reached by Back or Forward
  // already knows its depth; one just pushed is one deeper than the last.
  useEffect(() => {
    if (!isAddPath(pathname)) {
      depth.current = 0;
      session.current = null;
      return;
    }
    const known = (window.history.state as AddHistoryState)?.gwAddDepth;
    if (typeof known === "number") depth.current = known;
    else {
      depth.current += 1;
      window.history.replaceState({ ...window.history.state, gwAddDepth: depth.current }, "");
    }
  }, [pathname]);

  const begin = useCallback(
    (options: AddOptions) => {
      if (options.entryPoint) track("add_opened", { entry_point: options.entryPoint });
      // Moving between Add's own pages keeps the visit that's under way.
      if (isAddPath(pathname) && session.current) return;
      session.current = { source: options.source ?? visitSource() ?? "organic", openedAt: Date.now(), inApp: true };
    },
    [pathname],
  );

  const addLink = useCallback(
    (options: AddOptions = {}) => ({ href: addHref(options.title), onClick: () => begin(options) }),
    [begin],
  );

  const openAdd = useCallback(
    (options: AddOptions = {}) => {
      begin(options);
      router.push(addHref(options.title));
    },
    [begin, router],
  );

  const editGoodWord = useCallback(
    (title: Title, section: "note" | "audience") => {
      begin({});
      router.push(addHref(title, section));
    },
    [begin, router],
  );

  const started = useCallback(() => {
    // Opened directly (a reload, or a link from outside): this visit starts now.
    session.current ??= { source: visitSource() ?? "organic", openedAt: Date.now(), inApp: false };
    return session.current;
  }, []);

  const finish = useCallback(() => {
    const steps = depth.current;
    const inApp = session.current?.inApp ?? false;
    session.current = null;
    if (inApp && steps > 0) window.history.go(-steps);
    else router.replace("/you");
  }, [router]);

  // The weekend prompt's button links to ?add=1 (PRD F7.2): open Add once,
  // dropping the parameter so Back doesn't open it again.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("add") !== "1") return;
    url.searchParams.delete("add");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    openAdd({ entryPoint: "email" });
  }, [pathname, openAdd]);

  // `n` (add) and `/` (search) open Add on desktop (PRD F4, DS 3.9), unless
  // you're typing, a dialog or menu is open, or you're already there.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key !== "n" && e.key !== "/") || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || isTyping(e.target)) return;
      if (isAddPath(window.location.pathname) || document.querySelector("dialog[open], [role='menu']")) return;
      e.preventDefault();
      openAdd({ entryPoint: "shortcut" });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openAdd]);

  const value = useMemo(
    () => ({ addLink, openAdd, editGoodWord, started, finish }),
    [addLink, openAdd, editGoodWord, started, finish],
  );
  return <AddContext.Provider value={value}>{children}</AddContext.Provider>;
}
