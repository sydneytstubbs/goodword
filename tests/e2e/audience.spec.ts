import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { admin, createUser, deleteUsers, expectNoViolations, groupsOn, live, openMagicLink, type TestUser } from "./helpers/accounts";

// Friends as an audience (PRD F16.2), behind the home_enabled flag (F16.10).
// Priya has the flag and a friend (Jonah) and is in College crew with Tess;
// Bea has no flag and is in The girls with Tess. Invented titles go straight
// into the title cache, with TMDB ids no real title uses.

const base = 900_000_000 + Math.floor(Math.random() * 90_000_000);
const titles = {
  ferry: { id: `tv-${base}`, type: "tv", tmdbId: base, name: "The Night Ferry", year: 2024, genres: ["Drama"], accent: "plum" },
  moth: { id: `movie-${base + 1}`, type: "movie", tmdbId: base + 1, name: "Moth Season", year: 2023, genres: ["Horror"], accent: "clay" },
};

test.describe("friends as an audience", () => {
  test.skip(!live, "needs the Supabase project");
  test.describe.configure({ mode: "serial" });

  const users: TestUser[] = [];
  let priya: TestUser;
  let jonah: TestUser;
  let tess: TestUser;
  let bea: TestUser;
  const crew = randomUUID();
  const girls = randomUUID();

  async function group(id: string, name: string, owner: TestUser, members: TestUser[]) {
    await admin().from("groups").insert({ id, name, owner_id: owner.id, color: 1 });
    await admin()
      .from("group_members")
      .insert([owner, ...members].map((u, i) => ({ group_id: id, user_id: u.id, role: i === 0 ? "owner" : "member", welcome_seen_at: new Date().toISOString() })));
    await admin().from("invites").insert({ group_id: id, code: randomUUID().replaceAll("-", ""), created_by: owner.id });
  }

  test.beforeAll(async () => {
    priya = await createUser("Priya");
    jonah = await createUser("Jonah");
    tess = await createUser("Tess");
    bea = await createUser("Bea");
    users.push(priya, jonah, tess, bea);
    await admin().from("profiles").update({ home_enabled: true }).in("user_id", [priya.id, jonah.id]);
    const [low, high] = [priya.id, jonah.id].sort();
    await admin().from("friendships").insert({ user_low: low, user_high: high, status: "accepted", requested_by: priya.id, accepted_at: new Date().toISOString() });
    await group(crew, "College crew", priya, [tess]);
    await group(girls, "The girls", bea, [tess]);
    const { error } = await admin()
      .from("titles")
      .insert(
        Object.values(titles).map((t) => ({
          tmdb_id: t.tmdbId,
          media_type: t.type,
          title: t.name,
          year: t.year,
          genres: t.genres.map((name, i) => ({ id: i + 1, name })),
          accent: t.accent,
        })),
      );
    if (error) throw error;
  });

  test.afterAll(async () => {
    await deleteUsers(users);
    await admin().from("titles").delete().in("tmdb_id", [base, base + 1]);
  });

  async function signedIn(browser: Browser, user: TestUser, next: string): Promise<Page> {
    const page = await (await browser.newContext()).newPage();
    await openMagicLink(page, user, next);
    await page.waitForURL((u) => u.pathname === next);
    await page.route("**/api/titles/search?**", (route) =>
      route.fulfill({ json: { results: Object.values(titles), annotations: { mine: {}, friends: {} } } }),
    );
    return page;
  }

  /** On the Add page, search and pick a title; its own page opens (PRD F4, v1.10.0). */
  async function pick(page: Page, name: string) {
    await page.getByRole("combobox").fill("ni");
    await page.getByRole("option", { name: new RegExp(name) }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    return page.getByRole("main");
  }

  test("with the flag: Friends on and groups off, the toast names friends, and My Recs shows it", async ({ browser }) => {
    test.skip(!groupsOn, "goes through group screens; runs with NEXT_PUBLIC_GROUPS_ENABLED=true (PRD F16.7)");
    const page = await signedIn(browser, priya, `/list/${crew}`);
    await page.getByRole("main").getByRole("link", { name: "Add a movie or show I recommend" }).click();
    const form = await pick(page, "The Night Ferry");
    // Friends on, groups off (decision 5), in place on the page: Friends first, then each group.
    await expect(form.getByRole("checkbox", { name: /Your friends/ })).toBeChecked();
    await expect(form.getByRole("checkbox", { name: /College crew/ })).not.toBeChecked();
    await expectNoViolations(page);
    await form.getByRole("checkbox", { name: /College crew/ }).check();
    await form.getByRole("button", { name: "Add to My Recs" }).click();

    await expect(page.getByText("Your friends and College crew can see this.").filter({ visible: true })).toBeVisible();
    await expect
      .poll(async () => (await admin().from("good_words").select("friends_shared_at").eq("user_id", priya.id).maybeSingle()).data?.friends_shared_at)
      .not.toBeNull();

    // My Recs: the poster's name says it's shared with friends and the group.
    await page.goto("/you");
    const card = page.getByRole("link", { name: /^The Night Ferry, series, 2024\. .*Shared with your friends\. On College crew\./ });
    await expect(card).toBeVisible();
    await expectNoViolations(page);
  });

  test("with the flag: Change who sees it turns friends off", async ({ browser }) => {
    test.skip(!groupsOn, "goes through group screens; runs with NEXT_PUBLIC_GROUPS_ENABLED=true (PRD F16.7)");
    const page = await signedIn(browser, priya, `/title/tv/${base}`);
    await page.getByRole("button", { name: "Your good word" }).click();
    await page.getByRole("menuitem", { name: "Change who sees it" }).click();
    const audience = page.getByRole("group", { name: "Who can see it" });
    await expect(audience.getByRole("checkbox", { name: /Your friends/ })).toBeFocused();
    await audience.getByRole("checkbox", { name: /Your friends/ }).uncheck();
    await page.getByRole("main").getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(new RegExp(`/title/tv/${base}$`));
    await expect
      .poll(async () => (await admin().from("good_words").select("friends_shared_at").eq("user_id", priya.id).single()).data?.friends_shared_at)
      .toBeNull();
  });

  test("with everything off, it's on My Recs only", async ({ browser }) => {
    const page = await signedIn(browser, priya, `/list/${crew}`);
    // The tab bar's Add on phones, the rail's on desktop.
    await page.getByRole("link", { name: /^(Add a movie or show I recommend|Add a rec)$/ }).filter({ visible: true }).first().click();
    const form = await pick(page, "Moth Season");
    await form.getByRole("checkbox", { name: /Your friends/ }).uncheck();
    await form.getByRole("button", { name: "Add to My Recs" }).click();
    await expect(page.getByText("In your Recs. Only you can see it for now.").filter({ visible: true })).toBeVisible();
  });

});
