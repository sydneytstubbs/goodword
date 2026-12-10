"use server";

import { revalidatePath } from "next/cache";
import { backfillNext } from "@/lib/title-facts/backfill";
import { createClient } from "@/lib/supabase/server";

/** Fills in cast and facts for the next few titles on lists (PRD F16.12, open question 22). Admins only. */
export async function backfillTitleFacts(): Promise<void> {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_app_admin");
  if (isAdmin !== true) return;
  await backfillNext();
  revalidatePath("/admin/metrics");
}
