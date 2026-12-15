"use server";

import { refresh } from "next/cache";
import type { GoodWordSource, MyGoodWord, TitleType } from "@/components/domain/types";
import { recordEvent } from "@/lib/events/server";
import { createClient } from "@/lib/supabase/server";
import { titleRowId, toMine } from "./queries";

// Good word writes (PRD F4). Each calls a database function that checks
// membership and limits (supabase/migrations/…_good_words.sql), then refreshes
// the router so every list shows the change. The client applies it
// optimistically first and rolls back on failure (DS 5.10).

export type TitleRef = { type: TitleType; tmdbId: number };
export type Milestone = "first" | "tenth";
export type WriteResult =
  | { ok: true; milestone?: Milestone }
  | { ok: false; error: "failed" | "rateLimited" | "notFound" };

const FAILED: WriteResult = { ok: false, error: "failed" };

function validRef(ref: TitleRef): boolean {
  return (ref.type === "movie" || ref.type === "tv") && Number.isInteger(ref.tmdbId) && ref.tmdbId > 0;
}

async function resolve(ref: TitleRef): Promise<string | null | "failed"> {
  if (!validRef(ref)) return null;
  try {
    return await titleRowId(ref.type, ref.tmdbId);
  } catch {
    // TMDB is down and nobody has saved this title yet.
    return "failed";
  }
}

const note = (value: string) => value.trim().slice(0, 140);

export async function putGoodWord(
  ref: TitleRef,
  input: { note: string; groupIds: string[]; source: GoodWordSource; msFromAddOpened?: number; friends?: boolean },
): Promise<WriteResult> {
  const titleId = await resolve(ref);
  if (titleId === "failed") return FAILED;
  if (!titleId) return { ok: false, error: "notFound" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("put_good_word", {
    p_title: titleId,
    p_note: note(input.note),
    p_groups: input.groupIds,
    p_source: input.source,
    // Left out, friends sharing doesn't change (PRD F16.2).
    ...(input.friends !== undefined ? { p_friends: input.friends } : {}),
  });
  const result = (data as Array<{ status: string; milestone: Milestone | null }> | null)?.[0];
  if (error || !result) return FAILED;
  if (result.status === "rate_limited") return { ok: false, error: "rateLimited" };
  if (result.status !== "created" && result.status !== "updated") return FAILED;
  // Putting in a good word you already have just changes its groups (F4).
  if (result.status === "created") {
    // Watched it and vouched: it's done waiting (F17). Fine if there's nothing to remove.
    await supabase.from("want_to_watch").delete().eq("title_id", titleId);
    await recordEvent("good_word_created", {
      title_id: titleId,
      groups_count: input.groupIds.length,
      ...(input.friends !== undefined ? { friends: input.friends } : {}),
      has_note: note(input.note).length > 0,
      source: input.source,
      ms_from_add_opened: input.msFromAddOpened,
    });
  } else await recordEvent("good_word_edited", { field: "groups" });
  refresh();
  return { ok: true, ...(result.milestone ? { milestone: result.milestone } : {}) };
}

export async function editGoodWordNote(ref: TitleRef, value: string): Promise<WriteResult> {
  const titleId = await resolve(ref);
  if (!titleId || titleId === "failed") return FAILED;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("edit_good_word_note", { p_title: titleId, p_note: note(value) });
  if (error || data !== true) return FAILED;
  await recordEvent("good_word_edited", { field: "note" });
  refresh();
  return { ok: true };
}

export async function setGoodWordGroups(ref: TitleRef, groupIds: string[]): Promise<WriteResult> {
  const titleId = await resolve(ref);
  if (!titleId || titleId === "failed") return FAILED;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_good_word_groups", { p_title: titleId, p_groups: groupIds });
  if (error || data !== "updated") return FAILED;
  await recordEvent("good_word_edited", { field: "groups" });
  refresh();
  return { ok: true };
}

/** Change who sees it (PRD F16.2): friends and groups together, in one save. */
export async function setGoodWordAudience(ref: TitleRef, groupIds: string[], friends: boolean): Promise<WriteResult> {
  const titleId = await resolve(ref);
  if (!titleId || titleId === "failed") return FAILED;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_good_word_audience", { p_title: titleId, p_groups: groupIds, p_friends: friends });
  if (error || data !== "updated") return FAILED;
  await recordEvent("good_word_edited", { field: "friends" });
  refresh();
  return { ok: true };
}

export async function takeBackGoodWord(ref: TitleRef): Promise<WriteResult> {
  const titleId = await resolve(ref);
  if (!titleId || titleId === "failed") return FAILED;
  const supabase = await createClient();
  const { error } = await supabase.rpc("take_back_good_word", { p_title: titleId });
  if (error) return FAILED;
  await recordEvent("good_word_taken_back", { undone: false });
  refresh();
  return { ok: true };
}

/**
 * Before taking a good word back from a list that doesn't hold its details
 * (My Recs' poster grid, PRD F4 v1.11.0): your good word as it is, for Undo,
 * and how many comments are under it, since its conversation goes with it.
 * `comments` is null when it can't tell; `mine` is null when there's none.
 */
export async function takeBackPreview(ref: TitleRef): Promise<{ mine: MyGoodWord | null; comments: number | null }> {
  const unknown = { mine: null, comments: null };
  const titleId = await resolve(ref);
  if (!titleId || titleId === "failed") return unknown;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return unknown;
  const { data: word, error } = await supabase
    .from("good_words")
    .select("id, note, source, created_at, friends_shared_at, good_word_groups(group_id, shared_at)")
    .eq("user_id", auth.user.id)
    .eq("title_id", titleId)
    .maybeSingle<Parameters<typeof toMine>[0] & { id: string }>();
  if (error) return unknown;
  if (!word) return { mine: null, comments: 0 };
  const { data: state, error: stateError } = await supabase.rpc("word_conversation_state", { p_good_word: word.id });
  const count = (state as Array<{ comment_count: number }> | null)?.[0]?.comment_count ?? 0;
  return { mine: toMine(word), comments: stateError ? null : count };
}

/**
 * Puts a good word back exactly as it was (Undo, F4): after taking it back,
 * the snapshot is restored; after an edit, the old note and groups return.
 */
export async function restoreGoodWord(ref: TitleRef, snapshot: MyGoodWord): Promise<WriteResult> {
  const titleId = await resolve(ref);
  if (!titleId || titleId === "failed") return FAILED;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("restore_good_word", {
    p_title: titleId,
    p_note: note(snapshot.note),
    p_source: snapshot.source,
    p_created_at: snapshot.createdAt,
    p_groups: snapshot.groupIds,
    p_shared_at: snapshot.groupIds.map((id) => snapshot.sharedAt[id] ?? snapshot.createdAt),
    ...(snapshot.friendsSharedAt !== undefined ? { p_friends_shared_at: snapshot.friendsSharedAt } : {}),
  });
  if (error) return FAILED;
  if (data === "exists") {
    const [edited, moved] = await Promise.all([
      supabase.rpc("edit_good_word_note", { p_title: titleId, p_note: note(snapshot.note) }),
      snapshot.friendsSharedAt !== undefined
        ? supabase.rpc("set_good_word_audience", { p_title: titleId, p_groups: snapshot.groupIds, p_friends: Boolean(snapshot.friendsSharedAt) })
        : supabase.rpc("set_good_word_groups", { p_title: titleId, p_groups: snapshot.groupIds }),
    ]);
    if (edited.error || moved.error) return FAILED;
  } else if (data !== "restored") return FAILED;
  else await recordEvent("good_word_taken_back", { undone: true });
  refresh();
  return { ok: true };
}

/** The first-good-word prompt doesn't come back for this group (F5.7). */
export async function dismissJoinPrompt(groupId: string): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("dismiss_join_prompt", { p_group: groupId });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Who your good word is for (PRD F4.1, v1.18.0): exactly these friends. Only
 * on a good word shared with friends; the database ignores anyone who isn't
 * your friend.
 */
export async function recommendTo(ref: TitleRef, people: string[]): Promise<WriteResult> {
  const titleId = await resolve(ref);
  if (!titleId || titleId === "failed") return FAILED;
  const ids = [...new Set(people.filter((id) => UUID.test(id)))].slice(0, 50);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_good_word_recipients", { p_title: titleId, p_people: ids });
  if (error || typeof data !== "number") return FAILED;
  refresh();
  return { ok: true };
}
