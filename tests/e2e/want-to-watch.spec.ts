import { expect, test, type Browser, type Page } from "@playwright/test";
import { admin, createUser, deleteUsers, expectNoViolations, live, openMagicLink, type TestUser } from "./helpers/accounts";

// Want to watch (PRD F17): Priya saves Jonah's The Night Ferry from Home,
// finds it under Want to watch on My Recs, and takes it off from the title
// page. Its privacy (own rows only) is tested in tests/rls-want-to-watch.test.ts.
// Needs the 20261209120000 migration; skips until it has run.

const base = 900_000_000 + Math.floor(Math.random() * 90_000_000);
const ferry = { type: "tv", tmdbId: base, name: "The Night Ferry", year: 2024, accent: "plum" };

test.describe("Want to watch", () => {
  test.skip(!live, "needs the Supabase project");
  test.describe.configure({ mode: "serial" });

  const users: TestUser[] = [];
  let priya: TestUser;
  let jonah: TestUser;
  let migrated = false;

  test.beforeAll(async () => {
    migrated = !(await admin().from("want_to_watch").select("id").limit(1)).error;
    if (!migrated) return;
    priya = await createUser("Priya");
    jonah = await createUser("Jonah");
    users.push(priya, jonah);
    await admin().from("profiles").update({ home_enabled: true }).in("user_id", [priya.id, jonah.id]);
    const [low, high] = [priya.id, jonah.id].sort();
    await admin().from("friendships").insert({ user_low: low, user_high: high, status: "accepted", requested_by: jonah.id, accepted_at: new Date().toISOString() });
    const { data: title, error } = await admin()
      .from("titles")
      .insert({ tmdb_id: ferry.tmdbId, media_type: ferry.type, title: ferry.name, year: ferry.year, genres: [], accent: ferry.accent })
      .select("id")
      .single();
    if (error) throw error;
    const at = new Date().toISOString();
    await admin().from("good_words").insert({ user_id: jonah.id, title_id: title.id, note: "the ferry scene", created_at: at, friends_shared_at: at });
  });

  test.beforeEach(() => test.skip(!migrated, "run supabase/migrations/20261209120000_want_to_watch_and_avatars.sql first"));

  test.afterAll(async () => {
    if (!migrated) return;
    await deleteUsers(users);
    await admin().from("titles").delete().eq("tmdb_id", ferry.tmdbId);
  });

  async function signedIn(browser: Browser, user: TestUser, next: string): Promise<Page> {
    const page = await (await browser.newContext()).newPage();
    await openMagicLink(page, user, next);
    await page.waitForURL((u) => u.pathname === next);
    return page;
  }

  test("add from Home, find it on Want to watch, take it off from the title page", async ({ browser }) => {
    const page = await signedIn(browser, priya, "/home");
    const card = page.getByRole("article", { name: /The Night Ferry/ });
    // On a Home card it reads "Add to watch list", then "On my watch list" (PRD v1.9.0).
    const toggle = card.getByRole("button", { name: /Add to watch list/ });
    await toggle.click();
    await expect(card.getByRole("button", { name: /On my watch list/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("The Night Ferry is on your want to watch.").filter({ visible: true })).toBeVisible();
    // Comments are still one tap away.
    await expect(card.getByRole("link", { name: /Add a comment/ })).toBeVisible();
    await expectNoViolations(page);

    await page.goto("/you");
    // Both lists are always in view: a switch (PRD F5.3, v1.17.0).
    await page.getByRole("radiogroup", { name: "Which list" }).getByRole("radio", { name: "Want to watch" }).click();
    await expect(page).toHaveURL(/view=want-to-watch/);
    await expect(page.getByRole("link", { name: /^The Night Ferry/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "More for The Night Ferry" })).toBeVisible();
    await expectNoViolations(page);

    // The last view is remembered.
    await page.goto("/you");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Want to watch");

    await page.goto(`/title/tv/${ferry.tmdbId}`);
    await page.getByRole("button", { name: /On your want to watch/ }).click();
    await expect(page.getByText("Took The Night Ferry off your want to watch.").filter({ visible: true })).toBeVisible();
    await expect.poll(async () => (await admin().from("want_to_watch").select("id").eq("user_id", priya.id)).data?.length).toBe(0);
  });

});
