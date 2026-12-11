import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { admin, createUser, deleteUsers, expectNoViolations, groupsOn, live, openMagicLink, type TestUser } from "./helpers/accounts";

// Step 4 acceptance (PRD F4, F5, slice 4): put in a good word from Add and
// from a title, one card per title per group, edit, change groups, take back
// with Undo, the milestone, zero groups, a failed write, and the
// first-good-word prompt. Priya is in College crew (with Jonah) and The girls
// (with Tess). Invented titles are saved straight into the title cache, with
// TMDB ids no real title uses, so TMDB is never asked about them.

const base = 900_000_000 + Math.floor(Math.random() * 90_000_000);
const titles = {
  ferry: { id: `tv-${base}`, type: "tv", tmdbId: base, name: "The Night Ferry", year: 2024, genres: ["Drama"], accent: "plum" },
  lowTide: { id: `movie-${base + 1}`, type: "movie", tmdbId: base + 1, name: "Low Tide Club", year: 2023, genres: ["Comedy"], accent: "ochre" },
  moth: { id: `movie-${base + 2}`, type: "movie", tmdbId: base + 2, name: "Moth Season", genres: ["Horror"], accent: "clay" },
};

test.describe("the core loop", () => {
  test.skip(!live, "needs the Supabase environment variables");
  test.skip(!groupsOn, "built on group lists and group conversations; runs with NEXT_PUBLIC_GROUPS_ENABLED=true (PRD F16.7)");
  test.describe.configure({ mode: "serial" });

  const users: TestUser[] = [];
  let priya: TestUser;
  let jonah: TestUser;
  let tess: TestUser;
  let mo: TestUser;
  const crew = randomUUID();
  const girls = randomUUID();

  async function group(id: string, name: string, owner: TestUser, members: TestUser[]) {
    await admin().from("groups").insert({ id, name, owner_id: owner.id, color: 1 });
    await admin()
      .from("group_members")
      .insert([
        { group_id: id, user_id: owner.id, role: "owner", welcome_seen_at: new Date().toISOString() },
        ...members.map((m) => ({ group_id: id, user_id: m.id, role: "member", welcome_seen_at: new Date().toISOString() })),
      ]);
    await admin().from("invites").insert({ group_id: id, code: randomUUID().replaceAll("-", ""), created_by: owner.id });
  }

  test.beforeAll(async () => {
    priya = await createUser("Priya");
    jonah = await createUser("Jonah");
    tess = await createUser("Tess");
    mo = await createUser("Mo");
    users.push(priya, jonah, tess, mo);
    await group(crew, "College crew", priya, [jonah]);
    await group(girls, "The girls", priya, [tess]);
    const { error } = await admin()
      .from("titles")
      .insert(
        Object.values(titles).map((t) => ({
          tmdb_id: t.tmdbId,
          media_type: t.type,
          title: t.name,
          year: "year" in t ? t.year : null,
          genres: t.genres.map((name, i) => ({ id: i + 1, name })),
          accent: t.accent,
        })),
      );
    if (error) throw error;
  });

  test.afterAll(async () => {
    await deleteUsers(users);
    await admin().from("titles").delete().in("tmdb_id", [base, base + 1, base + 2]);
  });

  async function signedIn(browser: Browser, user: TestUser, next = "/list"): Promise<Page> {
    const page = await (await browser.newContext()).newPage();
    await openMagicLink(page, user, next);
    // Search returns the invented titles (the live route is tested in titles.spec).
    await page.route("**/api/titles/search?**", (route) =>
      route.fulfill({ json: { results: Object.values(titles), annotations: { mine: {}, friends: {} } } }),
    );
    return page;
  }

  /** On the Add page, search and pick a title; its own page opens (PRD F4, v1.10.0). */
  async function pick(page: Page, name: string) {
    await expect(page).toHaveURL(/\/add$/);
    await page.getByRole("combobox").fill("ni");
    await page.getByRole("option", { name: new RegExp(name) }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    return page.getByRole("main");
  }

  /** The tab bar's Add or the rail's, whichever this viewport shows. */
  const addLink = (page: Page) => page.getByRole("link", { name: /^(Add a movie or show I recommend|Add a rec)$/ }).filter({ visible: true }).first();

  test("J3: put in a good word from Add, see it on both lists, with the audience named", async ({ browser }) => {
    test.skip(!groupsOn, "goes through group screens; runs with NEXT_PUBLIC_GROUPS_ENABLED=true (PRD F16.7)");
    const page = await signedIn(browser, priya, `/list/${crew}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("College crew");
    await expect(page.getByRole("heading", { level: 2, name: "Nothing here yet" })).toBeVisible();
    await expectNoViolations(page);

    await page.getByRole("main").getByRole("link", { name: "Add a movie or show I recommend" }).click();
    const form = await pick(page, "The Night Ferry");
    const note = form.getByLabel("Anything to add? (optional)");
    // Defaults to Friends on, groups off (PRD F16.2); Priya picks both her groups too.
    await expect(form.getByRole("checkbox", { name: /Your friends/ })).toBeChecked();
    await expectNoViolations(page);
    await note.fill("ep 3 is where it gets you");
    await form.getByRole("checkbox", { name: /College crew/ }).check();
    await form.getByRole("checkbox", { name: /The girls/ }).check();
    await form.getByRole("button", { name: "Add to My Recs" }).click();

    // Back where Add was opened.
    await expect(page).toHaveURL(new RegExp(`/list/${crew}$`));
    // Priya has no friends yet, so the toast names who will see it. Names follow group order, which the docs leave open.
    await expect(page.getByText(/In your Recs\. (Jonah and Tess|Tess and Jonah) will see it\./).filter({ visible: true })).toBeVisible();
    const card = page.getByRole("link", { name: "The Night Ferry, series, 2024. Vouched for by You." });
    await expect(card).toBeVisible();
    await expect(card).toContainText("“ep 3 is where it gets you”");
    // The first good word ever is marked once (DS 4.1.20).
    await expect(page.getByRole("region", { name: "Your first good word." })).toBeVisible();
    await expectNoViolations(page);

    // Saved, on both lists, as organic.
    await page.reload();
    await expect(card).toBeVisible();
    await page.goto(`/list/${girls}`);
    await expect(page.getByRole("link", { name: /^The Night Ferry, series, 2024/ })).toBeVisible();
    const { data } = await admin().from("good_words").select("note, source, good_word_groups(group_id)").eq("user_id", priya.id).single();
    expect(data!.note).toBe("ep 3 is where it gets you");
    expect(data!.source).toBe("organic");
    expect((data!.good_word_groups as Array<{ group_id: string }>).map((g) => g.group_id).sort()).toEqual([crew, girls].sort());
  });

  test("J2: a friend adds the same title from its page and joins the same card", async ({ browser }) => {
    const page = await signedIn(browser, jonah, `/list/${crew}`);
    await expect(page.getByRole("link", { name: "The Night Ferry, series, 2024. Vouched for by Priya." })).toBeVisible();
    await page.getByRole("link", { name: /^The Night Ferry/ }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Night Ferry");
    await expect(page.getByText("“ep 3 is where it gets you”").filter({ visible: true })).toBeVisible();
    await expectNoViolations(page);
    await page.getByRole("main").getByRole("button", { name: "Recommend this" }).click();
    // The title's own Add page, straight from the title (no search).
    await expect(page).toHaveURL(new RegExp(`/add/tv/${base}$`));
    const form = page.getByRole("main");
    // Friends on, groups off by default (PRD F16.2): Jonah adds College crew.
    await form.getByRole("checkbox", { name: /College crew/ }).check();
    await form.getByRole("button", { name: "Add to My Recs" }).click();
    await expect(page).toHaveURL(new RegExp(`/title/tv/${base}$`));
    await expect(page.getByText("In your Recs. Priya will see it.").filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Your good word" })).toHaveAttribute("aria-pressed", "true");

    await page.goto(`/list/${crew}`);
    const cards = page.getByRole("link", { name: /^The Night Ferry/ });
    await expect(cards).toHaveCount(1);
    await expect(cards).toHaveAccessibleName("The Night Ferry, series, 2024. Vouched for by You and Priya.");
  });

  test("Home, which replaced All groups, shows one card naming each person once; other groups never see Jonah", async ({ browser }) => {
    const page = await signedIn(browser, priya, "/home");
    await page.goto("/list/all");
    await page.waitForURL((u) => u.pathname === "/home");
    const cards = page.getByRole("article", { name: /recommended The Night Ferry$/ });
    await expect(cards).toHaveCount(1);
    await expect(cards).toHaveAccessibleName("Jonah and You recommended The Night Ferry");
    await expectNoViolations(page);

    const tessPage = await signedIn(browser, tess, `/title/tv/${base}`);
    await expect(tessPage.getByText("Priya", { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(tessPage.getByText("Jonah")).toHaveCount(0);
  });

  test("edit note, change groups, take back, and Undo from the vouch menu", async ({ browser }) => {
    const page = await signedIn(browser, priya, `/title/tv/${base}`);
    const vouch = page.getByRole("button", { name: "Your good word" });

    await vouch.click();
    await page.getByRole("menuitem", { name: "Edit note" }).click();
    // The Add page edits it, with the note focused (PRD F4, v1.10.0).
    await expect(page).toHaveURL(new RegExp(`/add/tv/${base}#note$`));
    const edit = page.getByRole("main");
    await expect(edit.getByText("Your good word is already in.", { exact: false })).toBeVisible();
    await expect(edit.getByLabel("Anything to add? (optional)")).toBeFocused();
    await edit.getByLabel("Anything to add? (optional)").fill("the ferry scene");
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(new RegExp(`/title/tv/${base}$`));
    await expect(page.getByRole("main").getByText("“the ferry scene”").filter({ visible: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("main").getByText("“the ferry scene”").filter({ visible: true })).toBeVisible();

    await vouch.click();
    await page.getByRole("menuitem", { name: "Change who sees it" }).click();
    await expect(page).toHaveURL(new RegExp(`/add/tv/${base}#audience$`));
    const picker = page.getByRole("group", { name: "Who can see it" });
    await picker.getByRole("checkbox", { name: /The girls/ }).uncheck();
    await page.getByRole("main").getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(new RegExp(`/title/tv/${base}$`));
    await page.goto(`/list/${girls}`);
    await expect(page.getByRole("heading", { level: 2, name: "Nothing here yet" })).toBeVisible();

    await page.goto(`/title/tv/${base}`);
    await vouch.click();
    await page.getByRole("menuitem", { name: "Remove from My Recs" }).click();
    await expect(page.getByText("Taken back.").filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("main").getByRole("button", { name: "Recommend this" })).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(vouch).toBeVisible();
    // The page shows it back at once; wait for the restore to land before reloading.
    await expect.poll(async () => (await admin().from("good_words").select("id").eq("user_id", priya.id).eq("note", "the ferry scene")).data?.length).toBe(1);
    await page.reload();
    await expect(page.getByRole("main").getByText("“the ferry scene”").filter({ visible: true })).toBeVisible();
    const { data } = await admin().from("good_words").select("note, good_word_groups(group_id)").eq("user_id", priya.id).single();
    expect(data).toEqual({ note: "the ferry scene", good_word_groups: [{ group_id: crew }] });
  });

  test("with no groups or friends yet: shared with friends for later, and an Invite action", async ({ browser }) => {
    const page = await signedIn(browser, mo, "/you");
    await expect(page.getByRole("heading", { level: 2, name: "No recs yet" })).toBeVisible();
    await page.getByRole("main").getByRole("link", { name: "Add a movie or show I recommend" }).click();
    const form = await pick(page, "Moth Season");
    await expect(form.getByText("No friends yet. They'll see it once you add some.").filter({ visible: true })).toBeVisible();
    await form.getByRole("button", { name: "Add to My Recs" }).click();
    await expect(page).toHaveURL(/\/you$/);
    await expect(page.getByText("In your Recs. Invite friends to share it.").filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Invite" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Moth Season, film. Vouched for by You. Shared with your friends." })).toBeVisible();
    await expectNoViolations(page);
  });

  test("a failed write reverts, offers Retry, and keeps the note", async ({ browser }) => {
    const page = await signedIn(browser, priya, `/list/${crew}`);
    // Server actions post to the page with a Next-Action header.
    await page.route("**/*", (route) => (route.request().headers()["next-action"] ? route.abort() : route.fallback()));
    await addLink(page).click();
    const form = await pick(page, "Low Tide Club");
    await form.getByLabel("Anything to add? (optional)").fill("so funny");
    await form.getByRole("button", { name: "Add to My Recs" }).click();
    await expect(page.getByText("That didn't save. Check your connection and try again.").filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Low Tide Club/ })).toHaveCount(0);

    // The note is still there when the title is opened again, and it goes through once the network's back.
    await page.unroute("**/*");
    await addLink(page).click();
    const again = await pick(page, "Low Tide Club");
    await expect(again.getByLabel("Anything to add? (optional)")).toHaveValue("so funny");
    await again.getByRole("button", { name: "Add to My Recs" }).click();
    await expect(page).toHaveURL(new RegExp(`/list/${crew}$`));
    // Friends on, groups off by default (PRD F16.2), so it's on My Recs rather than College crew's.
    await expect
      .poll(async () => (await admin().from("good_words").select("id, titles!inner(title)").eq("user_id", priya.id).eq("titles.title", "Low Tide Club")).data?.length)
      .toBe(1);
    await page.goto("/you");
    await expect(page.getByRole("link", { name: /^Low Tide Club/ })).toBeVisible();
  });

  test("the first-good-word prompt appears after 20 seconds and stays dismissed", async ({ browser }) => {
    // Priya's Low Tide Club (from the test before) went to her friends only, the
    // default (PRD F16.2); she shares it into The girls so Tess's Recs aren't empty.
    const { data: lowTide } = await admin()
      .from("good_words")
      .select("id, titles!inner(title)")
      .eq("user_id", priya.id)
      .eq("titles.title", "Low Tide Club")
      .single();
    await admin().from("good_word_groups").upsert({ good_word_id: lowTide!.id, group_id: girls }, { onConflict: "good_word_id,group_id" });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.clock.install();
    await openMagicLink(page, tess, `/list/${girls}`);
    await expect(page.getByRole("link", { name: /^Low Tide Club/ })).toBeVisible();
    const prompt = page.getByRole("complementary", { name: "What's something you'd tell these folks to watch?" });
    await expect(prompt).toHaveCount(0);
    // The prompt's timer starts once the page hydrates, which can be after
    // the server-rendered cards show; keep the clock moving until it fires.
    await expect(async () => {
      await page.clock.fastForward(20_000);
      await expect(prompt).toBeVisible({ timeout: 1_000 });
    }).toPass();
    await expectNoViolations(page);
    await prompt.getByRole("button", { name: "Close" }).click();
    await expect(prompt).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    await page.reload();
    await page.clock.fastForward(20_000);
    await expect(page.getByRole("link", { name: /^Low Tide Club/ })).toBeVisible();
    await expect(prompt).toHaveCount(0);
  });
});
