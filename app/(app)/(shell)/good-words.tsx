"use client";

import { useRouter } from "next/navigation";
import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useOptimistic, useRef, useState, type ReactNode } from "react";
import type { SwitcherGroup } from "@/components/domain/group-switcher";
import type { GoodWordSource, MyGoodWord, Person, Title } from "@/components/domain/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  editGoodWordNote,
  takeBackPreview,
  putGoodWord,
  recommendTo as recommendToAction,
  restoreGoodWord,
  setGoodWordAudience,
  setGoodWordGroups,
  takeBackGoodWord,
  type Milestone,
  type TitleRef,
  type WriteResult,
} from "@/lib/good-words/actions";
import type { Overlay } from "@/lib/good-words/list";
import { audienceNames } from "@/lib/format";
import { conversationsEnabled, groupsEnabled } from "@/lib/flags";
import { t } from "@/lib/messages";

// The viewer's good words, written optimistically (DS 5.10, PRD F4): a change
// shows everywhere at once as an overlay on the server-rendered lists and
// title screens, while the server action runs. When it lands, the refreshed
// server data takes over; if it fails, the overlay drops (the change reverts)
// and a toast offers Retry. Writes run one at a time, so Undo never overtakes
// the change it undoes.

export type PutInput = {
  note: string;
  groupIds: string[];
  source: GoodWordSource;
  msFromAddOpened?: number;
  /** Shared with your friends (PRD F16.2). */
  friends?: boolean;
};

/** Friends are an audience, and how many you have. Null only while signed out. */
export type FriendsAudience = { count: number } | null;

/**
 * A good word put in offline (PRD F12, DS 5.12): kept on this device, shown
 * everywhere as if it were saved, captioned "Sending when you're back
 * online", and sent on reconnect. If the server turns it down, it stays with
 * Retry and Remove.
 */
export type QueuedGoodWord = { title: Title; input: PutInput; mine: MyGoodWord; status: "waiting" | "failed" };

type GoodWordsValue = {
  viewer: Person;
  groups: SwitcherGroup[];
  friends: FriendsAudience;
  /** Your streaming services in your region (TMDB provider ids), for "On my services". */
  myServices: number[];
  overlays: Overlay[];
  queued: QueuedGoodWord[];
  retryQueued: (titleId: string) => void;
  removeQueued: (titleId: string) => void;
  /** The viewer's good word on a title right now: pending changes over what the server said. */
  mineFor: (titleId: string, server: MyGoodWord | null) => MyGoodWord | null;
  put: (title: Title, input: PutInput, previous: MyGoodWord | null, onFail?: () => void) => void;
  editNote: (title: Title, mine: MyGoodWord, note: string) => void;
  /** Change groups, or with friends given, change who sees it (PRD F16.2). */
  setGroups: (title: Title, mine: MyGoodWord, groupIds: string[], friends?: boolean) => void;
  /** Take your good word back; from a list without its details (My Recs' grid), leave `mine` out. */
  takeBack: (title: Title, mine?: MyGoodWord | null) => void;
  /**
   * Who your good word is for (PRD F4.1, v1.18.0), sent after any of your
   * earlier writes (so after the good word itself). Resolves to whether it saved.
   */
  recommendTo: (title: Title, people: string[]) => Promise<boolean>;
  milestone: Milestone | null;
  /** A milestone reached elsewhere (the review deck), shown on the next list. */
  showMilestone: (milestone: Milestone) => void;
  dismissMilestone: () => void;
};

const GoodWordsContext = createContext<GoodWordsValue | null>(null);

export function useGoodWords(): GoodWordsValue {
  const value = useContext(GoodWordsContext);
  if (!value) throw new Error("useGoodWords must be used inside <GoodWordsProvider>");
  return value;
}

const ref = (title: Title): TitleRef => ({ type: title.type, tmdbId: title.tmdbId ?? 0 });

/** Lists it's newly on get "now"; lists it stays on keep their date. Friends likewise, when given. */
function withGroups(mine: MyGoodWord, groupIds: string[], now: string, friends?: boolean): MyGoodWord {
  return {
    ...mine,
    groupIds,
    sharedAt: Object.fromEntries(groupIds.map((id) => [id, mine.sharedAt[id] ?? now])),
    ...(friends !== undefined ? { friendsSharedAt: friends ? (mine.friendsSharedAt ?? now) : null } : {}),
  };
}

export function GoodWordsProvider({
  viewer,
  groups,
  friends = null,
  myServices,
  children,
}: {
  viewer: Person;
  groups: SwitcherGroup[];
  friends?: FriendsAudience;
  myServices: number[];
  children: ReactNode;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [overlays, addOverlay] = useOptimistic<Overlay[], Overlay>([], (state, next) => [
    ...state.filter((o) => o.title.id !== next.title.id),
    next,
  ]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const [milestone, setMilestone] = useState<Milestone | null>(null);

  // Offline good words, kept per person on this device.
  const storageKey = `gw:queued:${viewer.id}`;
  const [queued, setQueued] = useState<QueuedGoodWord[]>([]);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(saved)) setQueued(saved as QueuedGoodWord[]);
    } catch {
      // Storage unavailable: nothing was queued on this device.
    }
    loaded.current = true;
  }, [storageKey]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      if (queued.length === 0) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(queued));
    } catch {
      // Storage full or unavailable: the queue lasts as long as the page.
    }
  }, [queued, storageKey]);

  // Send what's waiting, one at a time. A dropped connection leaves the rest
  // waiting; a refusal from the server marks that one failed.
  const sending = useRef(false);
  const flush = useCallback(async () => {
    if (sending.current || !navigator.onLine) return;
    sending.current = true;
    let sent = false;
    try {
      const waiting = queued.filter((q) => q.status === "waiting");
      for (const item of waiting) {
        let result: WriteResult;
        try {
          result = await putGoodWord(ref(item.title), item.input);
        } catch {
          break;
        }
        if (result.ok) {
          sent = true;
          setQueued((q) => q.filter((x) => x.title.id !== item.title.id));
          if (result.milestone) setMilestone(result.milestone);
        } else {
          setQueued((q) => q.map((x) => (x.title.id === item.title.id ? { ...x, status: "failed" } : x)));
        }
      }
    } finally {
      sending.current = false;
      if (sent) router.refresh();
    }
  }, [queued, router]);
  useEffect(() => {
    if (queued.some((q) => q.status === "waiting")) void flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [flush, queued]);

  const retryQueued = useCallback((titleId: string) => {
    setQueued((q) => q.map((x) => (x.title.id === titleId ? { ...x, status: "waiting" } : x)));
  }, []);
  const removeQueued = useCallback((titleId: string) => {
    setQueued((q) => q.filter((x) => x.title.id !== titleId));
  }, []);

  /** Shows `overlay` now, runs `write` after any earlier writes, then reports. */
  const run = useCallback(
    (overlay: Overlay, write: () => Promise<WriteResult>, done: (result: WriteResult) => void) => {
      startTransition(async () => {
        addOverlay(overlay);
        const previous = queue.current;
        let release = () => {};
        queue.current = new Promise((resolve) => (release = resolve));
        await previous;
        let result: WriteResult;
        try {
          result = await write();
        } catch {
          result = { ok: false, error: "failed" };
        }
        release();
        done(result);
      });
    },
    [addOverlay],
  );

  const retryToast = useCallback(
    (retry: () => void) => showToast({ message: t("vouch.didntSave"), action: { label: t("common.retry"), onAction: retry } }),
    [showToast],
  );

  const failed = useCallback(
    (result: WriteResult, retry: () => void) => {
      if (result.ok) return;
      if (result.error === "rateLimited") showToast({ message: t("vouch.rateLimited") });
      else retryToast(retry);
    },
    [showToast, retryToast],
  );

  // Undo puts the good word back exactly as it was, quietly: the change it
  // undoes was already confirmed with a toast.
  const revert = useCallback(
    (title: Title, previous: MyGoodWord | null) => {
      const write = () => (previous ? restoreGoodWord(ref(title), previous) : takeBackGoodWord(ref(title)));
      const attempt = () => run({ title, mine: previous }, write, (result) => failed(result, attempt));
      attempt();
    },
    [run, failed],
  );

  const audienceToast = useCallback(
    (groupIds: string[], withFriends?: boolean) => {
      // Friends in the audience: "Your friends and College crew can see this." (PRD F16.2).
      if (withFriends && friends && friends.count > 0) {
        const picked = groups.filter((g) => groupIds.includes(g.id));
        if (picked.length === 0) return t("vouch.friendsSee");
        if (picked.length === 1) return t("vouch.friendsAndGroupSee", { group: picked[0].name });
        return t("vouch.friendsAndGroupsSee", { count: picked.length });
      }
      const seen = new Set<string>();
      const names: string[] = [];
      for (const group of groups.filter((g) => groupIds.includes(g.id))) {
        for (const member of group.members) {
          if (member.id === viewer.id || seen.has(member.id)) continue;
          seen.add(member.id);
          names.push(member.name);
        }
      }
      if (names.length > 0) return t("vouch.onListAudience", { names: audienceNames(names) });
      // Nobody picked, with groups or friends to pick from: only you.
      return groupIds.length === 0 && !withFriends && (groups.length > 0 || (friends?.count ?? 0) > 0) ? t("vouch.onListOnlyYou") : null;
    },
    [groups, viewer.id, friends],
  );

  const put = useCallback(
    (title: Title, input: PutInput, previous: MyGoodWord | null, onFail?: () => void) => {
      const now = new Date().toISOString();
      const mine = withGroups(
        previous ? { ...previous, note: input.note } : { note: input.note, groupIds: [], createdAt: now, source: input.source, sharedAt: {} },
        input.groupIds,
        now,
        input.friends,
      );
      // Offline: keep it on this device and send it on reconnect (PRD F12).
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        setQueued((q) => [...q.filter((x) => x.title.id !== title.id), { title, input, mine, status: "waiting" }]);
        showToast({ message: t("vouch.queued") });
        return;
      }
      // "In your Recs. Priya, Jonah, and 4 others will see it." with Undo, or,
      // with nobody else to see it yet, an Invite action (F4).
      const message = audienceToast(input.groupIds, input.friends);
      if (message) {
        showToast({ message, action: { label: t("common.undo"), onAction: () => revert(title, previous) } });
      } else {
        const onlyGroup = input.groupIds.length === 1 ? input.groupIds[0] : null;
        showToast({
          message: t("vouch.onListInvite"),
          action: { label: t("vouch.invite"), onAction: () => router.push(!groupsEnabled ? "/you/friends" : onlyGroup ? `/groups/${onlyGroup}` : "/groups/new") },
        });
      }
      const attempt = () =>
        run({ title, mine }, () => putGoodWord(ref(title), input), (result) => {
          if (result.ok) {
            if (result.milestone) setMilestone(result.milestone);
            return;
          }
          onFail?.();
          failed(result, attempt);
        });
      attempt();
    },
    [audienceToast, showToast, revert, router, run, failed],
  );

  const editNote = useCallback(
    (title: Title, mine: MyGoodWord, note: string) => {
      const attempt = () =>
        run({ title, mine: { ...mine, note: note.trim() } }, () => editGoodWordNote(ref(title), note), (result) =>
          failed(result, attempt),
        );
      attempt();
    },
    [run, failed],
  );

  const setGroups = useCallback(
    (title: Title, mine: MyGoodWord, groupIds: string[], withFriends?: boolean) => {
      const next = withGroups(mine, groupIds, new Date().toISOString(), withFriends);
      const write = () =>
        withFriends !== undefined ? setGoodWordAudience(ref(title), groupIds, withFriends) : setGoodWordGroups(ref(title), groupIds);
      const attempt = () => run({ title, mine: next }, write, (result) => failed(result, attempt));
      attempt();
    },
    [run, failed],
  );

  const takeBackNow = useCallback(
    (title: Title, mine: MyGoodWord) => {
      showToast({ message: t("vouch.takenBack"), action: { label: t("common.undo"), onAction: () => revert(title, mine) } });
      const attempt = () =>
        run({ title, mine: null }, () => takeBackGoodWord(ref(title)), (result) => failed(result, attempt));
      attempt();
    },
    [showToast, revert, run, failed],
  );

  // Taking a good word back takes the conversation under it too (PRD F4,
  // v1.11.0). With nothing to lose it's immediate, with Undo (DS 4.2.3); with
  // comments, or when we can't tell, a dialog says what goes first (DS 5.11).
  const [confirming, setConfirming] = useState<{ title: Title; mine: MyGoodWord; comments: number | null } | null>(null);
  const takeBack = useCallback(
    (title: Title, known?: MyGoodWord | null) => {
      const check = () =>
        takeBackPreview(ref(title))
          .catch(() => ({ mine: null, comments: null }))
          .then((preview) => (preview.comments === null && !known && !preview.mine ? null : preview));
      const attempt = (): void =>
        void check().then((preview) => {
          // Couldn't tell what it is: nothing changed, so offer Retry (DS 5.10).
          if (!preview) return retryToast(attempt);
          // What's on screen wins: it includes changes still on their way.
          const mine = known ?? preview.mine;
          if (!mine) return;
          // With conversations hidden (PRD v1.14.0) there are no comments to warn about.
          if (preview.comments === 0 || !conversationsEnabled) takeBackNow(title, mine);
          else setConfirming({ title, mine, comments: preview.comments });
        });
      attempt();
    },
    [takeBackNow, retryToast],
  );
  const confirmTakeBack = () => {
    if (!confirming) return;
    setConfirming(null);
    takeBackNow(confirming.title, confirming.mine);
  };

  // Queued good words show like saved ones; a change in flight wins over them.
  const shown: Overlay[] = useMemo(
    () => [
      ...queued.filter((q) => !overlays.some((o) => o.title.id === q.title.id)).map((q) => ({ title: q.title, mine: q.mine })),
      ...overlays,
    ],
    [queued, overlays],
  );

  const mineFor = useCallback(
    (titleId: string, server: MyGoodWord | null) => {
      const overlay = shown.find((o) => o.title.id === titleId);
      return overlay ? overlay.mine : server;
    },
    [shown],
  );

  const dismissMilestone = useCallback(() => setMilestone(null), []);
  const recommendTo = useCallback(async (title: Title, people: string[]) => {
    await queue.current;
    try {
      return (await recommendToAction(ref(title), people)).ok;
    } catch {
      return false;
    }
  }, []);
  const value = useMemo(
    () => ({
      viewer,
      groups,
      friends,
      myServices,
      overlays: shown,
      queued,
      retryQueued,
      removeQueued,
      mineFor,
      put,
      editNote,
      setGroups,
      takeBack,
      recommendTo,
      milestone,
      showMilestone: setMilestone,
      dismissMilestone,
    }),
    [viewer, groups, friends, myServices, shown, queued, retryQueued, removeQueued, mineFor, put, editNote, setGroups, takeBack, recommendTo, milestone, dismissMilestone],
  );

  return (
    <GoodWordsContext.Provider value={value}>
      {children}
      <Dialog
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title={confirming ? t("vouch.takeBackTitle", { title: confirming.title.name }) : ""}
        description={
          confirming?.comments ? t("vouch.takeBackComments", { count: confirming.comments }) : t("vouch.takeBackMaybeComments")
        }
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirming(null)}>
              {t("vouch.keepIt")}
            </Button>
            <Button variant="danger" onClick={confirmTakeBack}>
              {t("vouch.takeBackConfirm")}
            </Button>
          </>
        }
      />
    </GoodWordsContext.Provider>
  );
}
