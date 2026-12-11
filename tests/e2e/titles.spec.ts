import { expect, test, type Browser, type Page } from "@playwright/test";
import { admin, createUser, deleteUsers, expectNoViolations, live, openMagicLink, type TestUser } from "./helpers/accounts";

// Step 3 acceptance (PRD F3, slice 3): Add's search (a page since v1.10.0) in every state,
// the TMDB search route, the title cache, and typographic fallback posters.
// State tests mock the app's own search route with invented titles; the live
// tests hit TMDB through it and assert only on shape, never on real titles.
const tmdb = Boolean(process.env.TMDB_API_READ_TOKEN);

const invented = [
  { id: "tv-101", type: "tv", tmdbId: 101, name: "The Night Ferry", year: 2024, genres: ["Drama", "Mystery"], accent: "plum" },
  { id: "movie-202", type: "movie", tmdbId: 202, name: "Moth Season", genres: ["Horror"], accent: "clay" },
];

/** Opens the Add page (PRD F4, v1.10.0) from the tab bar below 1024px, or the rail from 1024px. */
async function openAdd(page: Page) {
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: /^(Add a movie or show I recommend|Add a rec)$/ })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/\/add$/);
  await expect(page.getByRole("heading", { level: 1, name: "Add a movie or show I recommend" })).toBeVisible();
  return page.getByRole("main");
}

test("the search route is for signed-in people only", async ({ request }) => {
  const res = await request.get("/api/titles/search?q=night");
  expect(res.status()).toBe(401);
});

test.describe("titles", () => {
  test.skip(!live, "needs the Supabase environment variables");
  test.describe.configure({ mode: "serial" });

  const users: TestUser[] = [];
  let bea: TestUser;

  test.beforeAll(async () => {
    bea = await createUser("Bea");
    users.push(bea);
  });

  test.afterAll(async () => deleteUsers(users));

  async function signedIn(browser: Browser, next = "/home"): Promise<Page> {
    const page = await (await browser.newContext()).newPage();
    await openMagicLink(page, bea, next);
    return page;
  }

  test("search states: loading, results with fallback posters, no results, error and Retry", async ({ browser }) => {
    const page = await signedIn(browser);
    let mode: "slow" | "results" | "none" | "error" = "slow";
    await page.route("**/api/titles/search?**", async (route) => {
      if (mode === "error") return route.fulfill({ status: 502, json: { error: "unavailable" } });
      if (mode === "slow") await new Promise((r) => setTimeout(r, 1200));
      return route.fulfill({ json: { results: mode === "none" ? [] : invented } });
    });

    const add = await openAdd(page);
    const search = add.getByRole("combobox", { name: "Search for a show or movie" });
    await expect(search).toBeFocused();

    await search.fill("ni");
    await expect(add.getByText("Searching")).toBeAttached();
    const results = add.getByRole("option");
    await expect(results).toHaveCount(2);
    await expect(add.getByText("2 results")).toBeAttached();

    // No posters from TMDB: typographic fallbacks, never an image.
    await expect(results.first()).toContainText("The Night Ferry");
    // Results show the year only (DS 4.2.4, v3.5.0).
    await expect(results.first()).toContainText("2024");
    await expect(results.first()).not.toContainText("Series");
    await expect(results.nth(1)).not.toContainText("Film");
    await expect(add.locator("img")).toHaveCount(0);
    await expectNoViolations(page);

    mode = "none";
    await search.fill("zzz");
    await expect(add.getByText("Nothing for “zzz”. Check the spelling, or try the original title.").filter({ visible: true })).toBeVisible();

    mode = "error";
    await search.fill("nite ferry");
    await expect(add.getByRole("alert")).toHaveText(/Search isn't working right now. Try again./);
    mode = "results";
    await add.getByRole("button", { name: "Retry" }).click();
    await expect(results).toHaveCount(2);

    // Arrows move, Esc clears, then leaves Add for where it was opened.
    await search.press("ArrowDown");
    await expect(results.nth(1)).toHaveAttribute("aria-selected", "true");
    await search.press("Escape");
    await expect(search).toHaveValue("");
    await search.press("Escape");
    await expect(page).toHaveURL(/\/home$/);
  });

  test("Back leaves Add for the page it was opened from", async ({ browser }) => {
    const page = await signedIn(browser);
    await expect(page).toHaveURL(/\/home$/);
    await openAdd(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole("heading", { name: "Start your own Recs" })).toBeVisible();
  });

  test("searching “night” returns movies and shows with posters in under a second", async ({ browser }) => {
    test.skip(!tmdb, "needs TMDB_API_READ_TOKEN");
    const page = await signedIn(browser);
    const add = await openAdd(page);
    const response = page.waitForResponse((r) => r.url().includes("/api/titles/search"));
    await add.getByRole("combobox").fill("night");
    const res = await response;
    expect(res.status()).toBe(200);
    const timing = res.request().timing();
    expect(timing.responseEnd).toBeLessThan(1000);

    const body = (await res.json()) as { results: Array<{ type: string; posterPath?: string }> };
    expect(body.results.length).toBeGreaterThan(0);
    expect(body.results.every((r) => r.type === "movie" || r.type === "tv")).toBe(true);
    expect(new Set(body.results.map((r) => r.type))).toEqual(new Set(["movie", "tv"]));

    const options = add.getByRole("option");
    await expect(options.first()).toBeVisible();
    for (const meta of await options.locator(".text-caption").allTextContents()) expect(meta).toMatch(/^(Film|Series)/);
    const poster = add.locator("img").first();
    await expect(poster).toHaveAttribute("srcset", /image\.tmdb\.org\/t\/p\/w154\/.+ 154w/);
    await expect(poster).toHaveAttribute("sizes", "48px");
    await expectNoViolations(page);
  });

  test("picking a result opens its Add page; its title page saves it to the cache with an accent", async ({ browser }) => {
    test.skip(!tmdb, "needs TMDB_API_READ_TOKEN");
    const page = await signedIn(browser);
    const add = await openAdd(page);
    const response = page.waitForResponse((r) => r.url().includes("/api/titles/search"));
    await add.getByRole("combobox").fill("night");
    const body = (await (await response).json()) as { results: Array<{ type: string; tmdbId: number; name: string }> };
    const first = add.getByRole("option").first();
    const name = (await first.locator(".text-card-title").textContent())!;
    await first.click();

    // A result opens the title's own Add page (DS 5.4, v3.10.0), with breadcrumbs back to search.
    const { type, tmdbId } = body.results.find((r) => r.name === name)!;
    await expect(page).toHaveURL(new RegExp(`/add/${type}/${tmdbId}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByRole("main").getByLabel("Anything to add? (optional)")).toBeVisible();
    // Friends on by default (PRD F16.2); Bea has none yet.
    await expect(page.getByText("No friends yet. They'll see it once you add some.").filter({ visible: true })).toBeVisible();
    await expectNoViolations(page);

    // Back returns to the search.
    await page.goBack();
    await expect(page).toHaveURL(/\/add$/);

    await page.goto(`/title/${type}/${tmdbId}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page).toHaveTitle(`${name} · Good Word`);
    await expect(page.getByText("Nobody you know has recommended this yet.").filter({ visible: true })).toBeVisible();
    await expectNoViolations(page);
    const { data } = await admin().from("titles").select("title, accent").eq("media_type", type).eq("tmdb_id", tmdbId).single();
    expect(data?.title).toBe(name);
    expect(data?.accent).toMatch(/^(clay|ochre|moss|plum)$/);

    // The search is remembered on this device.
    await page.goto("/home");
    const again = await openAdd(page);
    await expect(again.getByRole("heading", { name: "Recent searches" })).toBeVisible();
    await again.getByRole("button", { name: "night" }).click();
    await expect(again.getByRole("combobox")).toHaveValue("night");
    await again.getByRole("combobox").fill("");
    await again.getByRole("button", { name: "Clear", exact: true }).click();
    await expect(again.getByRole("heading", { name: "Recent searches" })).toBeHidden();
  });

  test("a title that doesn't exist says so", async ({ browser }) => {
    const page = await signedIn(browser, "/title/book/1");
    await expect(page.getByRole("heading", { level: 2, name: "We couldn't find that title" })).toBeVisible();
    await expectNoViolations(page);
    if (!tmdb) return;
    // A well-formed link to a title TMDB doesn't have.
    await page.goto("/title/movie/999999999");
    await expect(page.getByRole("heading", { level: 2, name: "We couldn't find that title" })).toBeVisible();
  });
});
