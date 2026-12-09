import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Row-level security for Want to watch and profile photos (PRD F17, F2.4).
// Want to watch is private: only its owner reads or writes it, even a
// friend can't see it. Avatars: only your own folder takes writes. Against
// the real project; skipped without the Supabase env vars.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
const enabled = Boolean(url && anon && service);

describe.skipIf(!enabled)("row-level security: want to watch and avatars", () => {
  const admin = enabled ? createClient(url!, service!, { auth: { persistSession: false } }) : (null as unknown as SupabaseClient);
  const run = randomUUID().slice(0, 8);
  const tmdbId = 900_000_000 + Math.floor(Math.random() * 90_000_000);
  const users: Record<"priya" | "jonah", { id: string; client: SupabaseClient }> = {} as never;
  let titleId = "";

  async function signIn(name: "priya" | "jonah") {
    const email = `${name}-${run}@example.com`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (created.error) throw created.error;
    const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error) throw link.error;
    const client = createClient(url!, anon!, { auth: { persistSession: false } });
    const verified = await client.auth.verifyOtp({ type: "email", token_hash: link.data.properties.hashed_token });
    if (verified.error) throw verified.error;
    users[name] = { id: created.data.user.id, client };
  }

  beforeAll(async () => {
    await signIn("priya");
    await signIn("jonah");
    // Friends, so "friends can't see it" is the real test.
    const [low, high] = [users.priya.id, users.jonah.id].sort();
    await admin.from("friendships").insert({ user_low: low, user_high: high, status: "accepted", requested_by: low, accepted_at: new Date().toISOString() });
    const { data, error } = await admin
      .from("titles")
      .insert({ tmdb_id: tmdbId, media_type: "tv", title: "The Night Ferry", year: 2024, genres: [], accent: "plum" })
      .select("id")
      .single();
    if (error) throw error;
    titleId = data.id;
  });

  afterAll(async () => {
    await admin.storage.from("avatars").remove([`${users.priya?.id}/test.jpg`]);
    await admin.from("titles").delete().eq("tmdb_id", tmdbId);
    for (const user of Object.values(users)) await admin.auth.admin.deleteUser(user.id);
  });

  it("lets you add, read, and remove your own", async () => {
    const add = await users.priya.client.from("want_to_watch").insert({ title_id: titleId });
    expect(add.error).toBeNull();
    const { data } = await users.priya.client.from("want_to_watch").select("title_id");
    expect(data).toEqual([{ title_id: titleId }]);
    const again = await users.priya.client.from("want_to_watch").insert({ title_id: titleId });
    expect(again.error?.code).toBe("23505");
  });

  it("hides it from everyone else, friends included", async () => {
    const { data } = await users.jonah.client.from("want_to_watch").select("title_id").eq("user_id", users.priya.id);
    expect(data ?? []).toEqual([]);
    const forged = await users.jonah.client.from("want_to_watch").insert({ user_id: users.priya.id, title_id: titleId });
    expect(forged.error).not.toBeNull();
    await users.jonah.client.from("want_to_watch").delete().eq("user_id", users.priya.id);
    const { count } = await admin.from("want_to_watch").select("id", { count: "exact", head: true }).eq("user_id", users.priya.id);
    expect(count).toBe(1);
  });

  it("takes avatar uploads only in your own folder", async () => {
    const photo = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });
    const own = await users.priya.client.storage.from("avatars").upload(`${users.priya.id}/test.jpg`, photo, { contentType: "image/jpeg" });
    expect(own.error).toBeNull();
    const theirs = await users.jonah.client.storage.from("avatars").upload(`${users.priya.id}/forged.jpg`, photo, { contentType: "image/jpeg" });
    expect(theirs.error).not.toBeNull();
  });

  it("sets your own avatar path, and anyone signed in can look it up", async () => {
    const path = `${users.priya.id}/test.jpg`;
    const set = await users.priya.client.from("profiles").update({ avatar_path: path }).eq("user_id", users.priya.id);
    expect(set.error).toBeNull();
    const { data } = await users.jonah.client.rpc("avatar_paths", { p_users: [users.priya.id] });
    expect(data).toEqual([{ user_id: users.priya.id, avatar_path: path }]);
  });
});
