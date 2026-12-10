import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isMissing } from "@/lib/supabase/missing";
import { avatarUrl } from "./paths";

/**
 * Your own photo: its URL, null for initials, or undefined when the database
 * doesn't have photos yet (the migration hasn't run), which hides Edit profile.
 */
export async function ownAvatar(userId: string): Promise<string | null | undefined> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("avatar_path").eq("user_id", userId).maybeSingle();
  if (error) return isMissing(error) ? undefined : null;
  const path = data?.avatar_path as string | null | undefined;
  return path ? avatarUrl(path) : null;
}
