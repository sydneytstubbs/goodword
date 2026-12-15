"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Icon } from "@/components/icon";
import { NoteField } from "@/components/domain/confirm-good-word";
import type { MyGoodWord, Title } from "@/components/domain/types";
import { GroupPickerFields, type GroupWithCount } from "@/components/domain/visibility-line";
import { RecommendToSheet } from "@/components/domain/recommend-to-sheet";
import type { Person } from "@/components/domain/types";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { nameList } from "@/lib/format";
import { readDraft, writeDraft } from "@/lib/add/storage";
import { groupsEnabled } from "@/lib/flags";
import { t } from "@/lib/messages";
import { useAdd } from "../../../add-provider";
import { useGoodWords } from "../../../good-words";
import { useWantToWatch } from "../../../want-to-watch";

// The form on a title's Add page (PRD F4, DS 5.4): the optional note, who
// sees it in place (Friends on and groups off for a new good word, PRD
// F16.2), and the button. For a good word you already have, it edits: the
// note and the audience save on their own, silently, like every edit.
// A new good word shared with friends then asks who it's especially for
// (PRD F4.1, v1.18.0); one you have shows who it's for, to change. Not ready
// to recommend it? Add to Want to watch instead (v1.18.0).

export function AddTitle({
  title,
  serverMine,
  myFriends,
  recipients: serverRecipients,
}: {
  title: Title;
  serverMine: MyGoodWord | null;
  /** Your friends, for Recommend to; empty when you have none. */
  myFriends: Person[];
  /** Who your good word is for, if you have one; null before the database has Recommend to. */
  recipients: string[] | null;
}) {
  const { groups, friends, mineFor, put, editNote, setGroups, recommendTo } = useGoodWords();
  const { started, finish } = useAdd();
  const { available: wantToWatchAvailable, set: setWantToWatch } = useWantToWatch();
  const { showToast } = useToast();
  const mine = mineFor(title.id, serverMine);
  // Recommend to: after a new good word (asking), or changing an existing one's.
  const [asking, setAsking] = useState<"new" | "edit" | null>(null);
  const [recipients, setRecipients] = useState(serverRecipients ?? []);
  const canRecommendTo = myFriends.length > 0 && serverRecipients !== null;

  async function sendTo(ids: string[], then: () => void) {
    const before = recipients;
    setRecipients(ids);
    then();
    const ok = await recommendTo(title, ids);
    if (!ok) {
      setRecipients(before);
      showToast({ message: t("recommendTo.didntSave"), action: { label: t("common.retry"), onAction: () => void sendTo(ids, () => {}) } });
      return;
    }
    if (ids.length > 0) {
      const first = myFriends.find((f) => f.id === ids[0]);
      showToast({ message: t("recommendTo.sent", { count: ids.length, name: first?.name ?? "" }) });
    }
  }

  // What the page opens with: your good word as it is, or a new one.
  const [note, setNote] = useState(mine?.note ?? "");
  // With groups off, a good word keeps the groups it's in: there are no toggles to put them back (F16.7).
  const [selected, setSelected] = useState<string[]>(() =>
    mine ? mine.groupIds : groupsEnabled && !friends ? groups.map((g) => g.id) : [],
  );
  const [friendsOn, setFriendsOn] = useState(() => (mine ? Boolean(mine.friendsSharedAt) : true));

  const withCounts: GroupWithCount[] = groups.map((g) => ({ id: g.id, name: g.name, memberCount: g.members.length }));
  const pickable = groupsEnabled ? withCounts : [];
  const friendsPick = friends ? { on: friendsOn, count: friends.count } : undefined;

  useEffect(() => {
    // Start the clock for a visit that began right here (H3).
    started();
    // A note typed earlier this session and not saved comes back (DS 5.4).
    // Read after hydration: the server can't see this device's drafts.
    const draft = readDraft(title.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (draft !== null) setNote(draft);
    // Edit note and Change who sees it land on their part of the page.
    const section = window.location.hash.slice(1);
    const target =
      section === "note"
        ? document.querySelector<HTMLElement>("#note textarea")
        : section === "audience"
          ? document.querySelector<HTMLElement>("#audience input")
          : null;
    target?.focus();
  }, [started, title.id]);

  function changeNote(value: string) {
    setNote(value);
    writeDraft(title.id, value);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const typed = note;
    writeDraft(title.id, "");
    if (!mine) {
      // Offline, it waits on this device and sends on reconnect (PRD F12).
      const { source, openedAt } = started();
      put(
        title,
        { note: typed, groupIds: selected, source, msFromAddOpened: Date.now() - openedAt, ...(friends ? { friends: friendsOn } : {}) },
        null,
        () => writeDraft(title.id, typed),
      );
      // Shared with friends, online, with friends to pick: who's it for? (F4.1)
      if (friends && friendsOn && canRecommendTo && navigator.onLine !== false) {
        setAsking("new");
        return;
      }
    } else {
      let current = mine;
      if (typed.trim() !== mine.note) {
        editNote(title, mine, typed);
        current = { ...mine, note: typed.trim() };
      }
      const audienceChanged =
        selected.length !== mine.groupIds.length ||
        selected.some((id) => !mine.groupIds.includes(id)) ||
        (friends !== null && friendsOn !== Boolean(mine.friendsSharedAt));
      if (audienceChanged) {
        // Your groups in their usual order; groups not shown as toggles keep their place (F16.7).
        const allIds = groups.map((g) => g.id);
        const ordered = [...allIds.filter((id) => selected.includes(id)), ...selected.filter((id) => !allIds.includes(id))];
        setGroups(title, current, ordered, friends ? friendsOn : undefined);
      }
    }
    finish();
  }

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-6">
        {mine && (
          <p className="flex items-start gap-2 text-body text-default">
            <Icon name="vouched" size={20} className="mt-0.5 shrink-0 text-action-text" />
            {t("add.already")}
          </p>
        )}
        <div id="note">
          <NoteField value={note} onValueChange={changeNote} />
        </div>
        {(friendsPick || pickable.length > 0) && (
          <div id="audience">
            <GroupPickerFields
              groups={pickable}
              selectedIds={selected}
              onSelectedChange={setSelected}
              friends={friendsPick}
              onFriendsChange={setFriendsOn}
              showLegend
            />
          </div>
        )}
        {/* Who an existing good word shared with friends is for (F4.1, v1.18.0). */}
        {mine && mine.friendsSharedAt && canRecommendTo && (
          <button
            type="button"
            onClick={() => setAsking("edit")}
            className="-mx-2 flex min-h-14 items-center gap-3 rounded-control px-2 text-start transition duration-fast ease-standard hover:bg-surface-hover active:bg-surface-pressed fc-edge"
          >
            <Icon name="friends" size={20} className="shrink-0 text-muted" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-body text-default">{recipients.length > 0 ? t("recommendTo.change") : t("recommendTo.changeNone")}</span>
              {recipients.length > 0 && (
                <span className="truncate text-caption text-muted">
                  {nameList(recipients.map((id) => myFriends.find((f) => f.id === id)?.name ?? "").filter(Boolean))}
                </span>
              )}
            </span>
            <Icon name="forward" size={16} className="text-muted" />
          </button>
        )}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="lg" onClick={finish}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" variant="primary" size="lg" icon={mine ? undefined : "add"} fullWidth>
            {mine ? t("add.save") : t("add.submit")}
          </Button>
        </div>
        {/* Not ready to recommend it: save it for later instead (F17, v1.18.0). */}
        {!mine && wantToWatchAvailable && (
          <button
            type="button"
            onClick={() => {
              writeDraft(title.id, "");
              setWantToWatch(title, true);
              finish();
            }}
            className="inline-flex min-h-target items-center gap-2 self-center rounded-control px-2 text-label font-medium text-action-text underline-offset-4 hover:underline fc-edge"
          >
            <Icon name="wantToWatch" size={16} />
            {t("add.wantToWatchInstead")}
          </button>
        )}
      </form>
      {asking && (
        <RecommendToSheet
          open
          titleName={title.name}
          friends={myFriends}
          initial={asking === "edit" ? recipients : []}
          editing={asking === "edit"}
          onDone={(ids) => void sendTo(ids, () => (asking === "new" ? finish() : setAsking(null)))}
          onSkip={() => (asking === "new" ? finish() : setAsking(null))}
        />
      )}
    </>
  );
}
