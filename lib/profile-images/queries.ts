import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isMissing } from "@/lib/supabase/missing";
import { profileImageUrl } from "./paths";

/** An image's URL, null when there's none, or undefined when the database doesn't have that kind yet. */
export type ImageUrl = string | null | undefined;

/**
 * Your own photo and cover photo. Each is undefined until its migration has
 * run (photos in step 25, covers in step 27), which hides its controls.
 */
export async function ownProfileImages(userId: string): Promise<{ avatar: ImageUrl; cover: ImageUrl }> {
  const supabase = await createClient();
  const both = await supabase.from("profiles").select("avatar_path, cover_path").eq("user_id", userId).maybeSingle();
  if (!both.error) {
    const { avatar_path: avatar, cover_path: cover } = (both.data ?? {}) as { avatar_path?: string | null; cover_path?: string | null };
    return { avatar: avatar ? profileImageUrl("avatar", avatar) : null, cover: cover ? profileImageUrl("cover", cover) : null };
  }
  if (!isMissing(both.error)) return { avatar: null, cover: null };
  // Photos without covers: only step 25's migration has run.
  const photo = await supabase.from("profiles").select("avatar_path").eq("user_id", userId).maybeSingle();
  if (photo.error) return { avatar: isMissing(photo.error) ? undefined : null, cover: undefined };
  const path = (photo.data as { avatar_path?: string | null } | null)?.avatar_path;
  return { avatar: path ? profileImageUrl("avatar", path) : null, cover: undefined };
}

/** Someone's cover photo for their person view (F8), or null. */
export async function coverFor(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cover_path", { p_user: userId });
  return !error && typeof data === "string" ? profileImageUrl("cover", data) : null;
}
