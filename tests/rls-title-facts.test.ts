import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Row-level security for title facts (PRD F16.12, section 8): anyone signed
// in can read them, nobody but the server writes them, and only the server
// can claim a title for a run. Against the real project; skipped without the
// Supabase env vars.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
const enabled = Boolean(url && anon && service);

describe.skipIf(!enabled)("row-level security: title facts", () => {
  const admin = enabled ? createClient(url!, service!, { auth: { persistSession: false } }) : (null as unknown as SupabaseClient);
  const run = randomUUID().slice(0, 8);
  let userId = "";
  let client: SupabaseClient;
  let titleId = "";
  const tmdbId = 900_000_000 + Math.floor(Math.random() * 1_000_000);

  beforeAll(async () => {
    const email = `bea-${run}@example.com`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (created.error) throw created.error;
    userId = created.data.user.id;
    const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error) throw link.error;
    client = createClient(url!, anon!, { auth: { persistSession: false } });
    const verified = await client.auth.verifyOtp({ type: "email", token_hash: link.data.properties.hashed_token });
    if (verified.error) throw verified.error;
    const title = await admin
      .from("titles")
      .insert({ tmdb_id: tmdbId, media_type: "movie", title: "Moth Season", accent: "plum", cast: [] })
      .select("id")
      .single();
    if (title.error) throw title.error;
    titleId = title.data.id;
    const facts = await admin.from("title_facts").insert({
      title_id: titleId,
      status: "ready",
      wikipedia_title: "Moth Season",
      facts: { matters: [{ text: "Invented for a test.", source_sentence: "Invented for a test, too.", section: "Themes" }], behind: [] },
    });
    if (facts.error) throw facts.error;
  });

  afterAll(async () => {
    if (titleId) await admin.from("titles").delete().eq("id", titleId);
    if (userId) await admin.auth.admin.deleteUser(userId);
  });

  it("lets anyone signed in read a title's facts", async () => {
    const { data, error } = await client.from("title_facts").select("status").eq("title_id", titleId).single();
    expect(error).toBeNull();
    expect(data?.status).toBe("ready");
  });

  it("hides them from signed-out visitors", async () => {
    const visitor = createClient(url!, anon!, { auth: { persistSession: false } });
    const { data } = await visitor.from("title_facts").select("status").eq("title_id", titleId);
    expect(data ?? []).toEqual([]);
  });

  it("won't let a signed-in user write facts or a title's cast", async () => {
    await client.from("title_facts").update({ status: "none" }).eq("title_id", titleId);
    await client.from("titles").update({ cast: [{ id: 1, name: "Forged" }] }).eq("id", titleId);
    const facts = await admin.from("title_facts").select("status").eq("title_id", titleId).single();
    const title = await admin.from("titles").select("cast").eq("id", titleId).single();
    expect(facts.data?.status).toBe("ready");
    expect(title.data?.cast).toEqual([]);
  });

  it("lets only the server claim a title for a run, once", async () => {
    const asUser = await client.rpc("claim_title_facts", { p_title: titleId });
    expect(asUser.error).not.toBeNull();
    await admin.from("title_facts").delete().eq("title_id", titleId);
    const first = await admin.rpc("claim_title_facts", { p_title: titleId });
    const second = await admin.rpc("claim_title_facts", { p_title: titleId });
    expect(first.data).toBe(true);
    expect(second.data).toBe(false);
  });
});
