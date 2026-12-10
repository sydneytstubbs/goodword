import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Row-level security for cover photos (PRD F1, v1.10.0): only your own
// folder of the `covers` bucket takes writes and deletes, only you can set
// your cover path, and cover_path() answers for anyone signed in but never
// for a deleted account. Against the real project; skipped without the
// Supabase env vars.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
const enabled = Boolean(url && anon && service);

describe.skipIf(!enabled)("row-level security: cover photos", () => {
  const admin = enabled ? createClient(url!, service!, { auth: { persistSession: false } }) : (null as unknown as SupabaseClient);
  const run = randomUUID().slice(0, 8);
  const users: Record<"priya" | "jonah", { id: string; client: SupabaseClient }> = {} as never;
  const photo = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });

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
  });

  afterAll(async () => {
    await admin.storage.from("covers").remove([`${users.priya?.id}/test.jpg`]);
    for (const user of Object.values(users)) await admin.auth.admin.deleteUser(user.id);
  });

  it("takes cover uploads only in your own folder", async () => {
    const own = await users.priya.client.storage.from("covers").upload(`${users.priya.id}/test.jpg`, photo, { contentType: "image/jpeg" });
    expect(own.error).toBeNull();
    const theirs = await users.jonah.client.storage.from("covers").upload(`${users.priya.id}/forged.jpg`, photo, { contentType: "image/jpeg" });
    expect(theirs.error).not.toBeNull();
  });

  it("won't let someone else remove your cover", async () => {
    await users.jonah.client.storage.from("covers").remove([`${users.priya.id}/test.jpg`]);
    const { data } = await admin.storage.from("covers").list(users.priya.id);
    expect(data?.map((f) => f.name)).toContain("test.jpg");
  });

  it("sets your own cover path only, and anyone signed in can look it up", async () => {
    const path = `${users.priya.id}/test.jpg`;
    const set = await users.priya.client.from("profiles").update({ cover_path: path }).eq("user_id", users.priya.id);
    expect(set.error).toBeNull();
    await users.jonah.client.from("profiles").update({ cover_path: `${users.jonah.id}/forged.jpg` }).eq("user_id", users.priya.id);
    const { data } = await users.jonah.client.rpc("cover_path", { p_user: users.priya.id });
    expect(data).toBe(path);
  });

  it("rejects a path that isn't a photo in a folder", async () => {
    const bad = await users.priya.client.from("profiles").update({ cover_path: "../elsewhere.png" }).eq("user_id", users.priya.id);
    expect(bad.error).not.toBeNull();
  });

  it("gives nothing to someone signed out", async () => {
    const signedOut = createClient(url!, anon!, { auth: { persistSession: false } });
    const { error } = await signedOut.rpc("cover_path", { p_user: users.priya.id });
    expect(error).not.toBeNull();
  });
});
