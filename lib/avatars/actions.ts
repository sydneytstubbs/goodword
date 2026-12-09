"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { AVATAR_BUCKET, avatarUrl, isOwnAvatarPath } from "./paths";

// Profile photo reads and writes (PRD F2.4). The browser uploads the cropped,
// resized photo straight to storage (only your own folder takes writes);
// these record it on your profile and remove the one it replaces.

const UUID = /^[0-9a-f-]{36}$/i;

/** Photos for the people on screen, by user id; ids without one are left out. */
export async function avatarUrls(ids: string[]): Promise<Record<string, string>> {
  const users = [...new Set(ids.filter((id) => UUID.test(id)))].slice(0, 200);
  if (users.length === 0) return {};
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("avatar_paths", { p_users: users });
  // Before the migration runs there's no function: everyone has initials.
  if (error) return {};
  return Object.fromEntries((data as Array<{ user_id: string; avatar_path: string }>).map((r) => [r.user_id, avatarUrl(r.avatar_path)]));
}

async function setPath(next: string | null): Promise<boolean> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId || (next !== null && !isOwnAvatarPath(next, userId))) return false;
  const { data: profile } = await supabase.from("profiles").select("avatar_path").eq("user_id", userId).maybeSingle();
  const { error } = await supabase.from("profiles").update({ avatar_path: next }).eq("user_id", userId);
  if (error) return false;
  const previous = profile?.avatar_path as string | null | undefined;
  // The old file goes; if that fails it's just an orphan in your own folder.
  if (previous && previous !== next) await supabase.storage.from(AVATAR_BUCKET).remove([previous]);
  refresh();
  return true;
}

/** Uses a photo you've just uploaded to your own folder. */
export async function saveAvatar(path: string): Promise<boolean> {
  return setPath(path);
}

export async function removeAvatar(): Promise<boolean> {
  return setPath(null);
}
