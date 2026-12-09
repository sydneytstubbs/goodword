"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { titleRowId } from "@/lib/good-words/queries";
import type { TitleRef, WriteResult } from "@/lib/good-words/actions";

// Want to watch writes (PRD F17). Private rows under row-level security; the
// client shows the change at once and rolls back on failure (DS 5.10).

const FAILED: WriteResult = { ok: false, error: "failed" };

async function rowId(ref: TitleRef): Promise<string | null> {
  if ((ref.type !== "movie" && ref.type !== "tv") || !Number.isInteger(ref.tmdbId) || ref.tmdbId <= 0) return null;
  return titleRowId(ref.type, ref.tmdbId).catch(() => null);
}

export async function addToWantToWatch(ref: TitleRef): Promise<WriteResult> {
  const titleId = await rowId(ref);
  if (!titleId) return FAILED;
  const supabase = await createClient();
  const { error } = await supabase.from("want_to_watch").insert({ title_id: titleId });
  // Already there (another tab added it) is fine.
  if (error && error.code !== "23505") return FAILED;
  refresh();
  return { ok: true };
}

export async function removeFromWantToWatch(ref: TitleRef): Promise<WriteResult> {
  const titleId = await rowId(ref);
  if (!titleId) return FAILED;
  const supabase = await createClient();
  const { error } = await supabase.from("want_to_watch").delete().eq("title_id", titleId);
  if (error) return FAILED;
  refresh();
  return { ok: true };
}
