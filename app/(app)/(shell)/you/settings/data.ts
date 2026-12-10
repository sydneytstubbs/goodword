import "server-only";
import { createClient } from "@/lib/supabase/server";
import { fetchRegionProviders } from "@/lib/tmdb/client";
import type { Provider } from "@/lib/tmdb/normalize";
import type { Prefs } from "./notifications";

// What Settings' pages read (PRD F11). A failed read throws to Settings'
// error state (DS 4.1.19); TMDB being down only empties the services list.

export async function notificationPrefs(userId: string): Promise<Prefs> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notification_prefs")
    .select("digest, mention_email, group_joins, weekend_prompt")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("notification prefs didn't load");
  // No row yet means the defaults: everything on.
  return {
    digest: data?.digest ?? true,
    mention_email: data?.mention_email ?? true,
    group_joins: data?.group_joins ?? true,
    weekend_prompt: data?.weekend_prompt ?? true,
  };
}

/** The services you've picked in your region (provider ids). */
export async function myServiceIds(userId: string, region: string): Promise<number[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("streaming_services").select("provider_ids").eq("user_id", userId).eq("region", region).maybeSingle();
  if (error) throw new Error("streaming services didn't load");
  return (data?.provider_ids as number[] | undefined) ?? [];
}

/** Every service in your region, most popular first; empty if TMDB is down. */
export async function regionProviders(region: string): Promise<Provider[]> {
  return fetchRegionProviders(region).catch((): Provider[] => []);
}

export async function shareLink(userId: string): Promise<{ enabled: boolean; token: string | null; views: number }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("share_links").select("enabled, token, view_count").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("share link didn't load");
  return { enabled: data?.enabled ?? false, token: (data?.token as string | undefined) ?? null, views: data?.view_count ?? 0 };
}
