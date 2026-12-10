import "server-only";
import { createClient } from "@/lib/supabase/server";
import { TOUR_MILESTONE, TOUR_SINCE } from "./constants";

/**
 * Whether the first-run tour (PRD F10, v1.11.0) should open by itself: for
 * accounts set up since it shipped, until they finish or skip it. Everyone
 * else can open it from Settings. If we can't tell, it stays closed.
 */
export async function tourDue(userId: string, onboardedAt: string | null): Promise<boolean> {
  if (!onboardedAt || onboardedAt < TOUR_SINCE) return false;
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("milestones").eq("user_id", userId).maybeSingle<{ milestones: string[] }>();
  return !error && Boolean(data) && !data!.milestones.includes(TOUR_MILESTONE);
}
