"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isOwnImagePath, PROFILE_IMAGES, profileImageUrl, type ProfileImage } from "./paths";

// Profile image reads and writes (PRD F1). The browser uploads the cropped,
// resized image straight to storage (only your own folder takes writes);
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
  return Object.fromEntries(
    (data as Array<{ user_id: string; avatar_path: string }>).map((r) => [r.user_id, profileImageUrl("avatar", r.avatar_path)]),
  );
}

async function setPath(kind: ProfileImage, next: string | null): Promise<boolean> {
  const { bucket, column } = PROFILE_IMAGES[kind];
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId || (next !== null && !isOwnImagePath(next, userId))) return false;
  const { data: profile } = await supabase.from("profiles").select(column).eq("user_id", userId).maybeSingle();
  const { error } = await supabase.from("profiles").update({ [column]: next }).eq("user_id", userId);
  if (error) return false;
  const previous = (profile as Record<string, string | null> | null)?.[column];
  // The old file goes; if that fails it's just an orphan in your own folder.
  if (previous && previous !== next) await supabase.storage.from(bucket).remove([previous]);
  refresh();
  return true;
}

/** Uses an image you've just uploaded to your own folder. */
export async function saveProfileImage(kind: ProfileImage, path: string): Promise<boolean> {
  return setPath(kind, path);
}

export async function removeProfileImage(kind: ProfileImage): Promise<boolean> {
  return setPath(kind, null);
}
