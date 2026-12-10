"use server";

import { createClient } from "@/lib/supabase/server";
import { TOUR_MILESTONE } from "./constants";

/** Marks the tour seen (finished or skipped). False if it didn't save; it may show once more. */
export async function finishTour(): Promise<boolean> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return false;
  const { data, error } = await supabase.from("profiles").select("milestones").eq("user_id", auth.user.id).maybeSingle<{ milestones: string[] }>();
  if (error || !data) return false;
  if (data.milestones.includes(TOUR_MILESTONE)) return true;
  const { error: saveError } = await supabase
    .from("profiles")
    .update({ milestones: [...data.milestones, TOUR_MILESTONE] })
    .eq("user_id", auth.user.id);
  return !saveError;
}
