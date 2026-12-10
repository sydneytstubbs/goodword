import { expect, test } from "@playwright/test";
import { admin, createUser, deleteUsers, expectNoViolations, live, openMagicLink, type TestUser } from "./helpers/accounts";

// The first-run tour (PRD F10, F11, v1.11.0): four cards on Home, once for a
// new account, recorded in profiles.milestones, and replayable from Settings.

test.describe("the first-run tour", () => {
  test.skip(!live, "needs the Supabase project");
  test.describe.configure({ mode: "serial" });

  const users: TestUser[] = [];
  let bea: TestUser;

  test.beforeAll(async () => {
    bea = await createUser("Bea");
    users.push(bea);
    // A brand-new account: onboarded today, tour not seen yet.
    await admin().from("profiles").update({ milestones: [] }).eq("user_id", bea.id);
  });

  test.afterAll(async () => {
    await deleteUsers(users);
  });

  test("shows once on Home, steps through four cards, and stays closed after", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openMagicLink(page, bea, "/home");
    await page.waitForURL((u) => u.pathname === "/home");
    const tour = page.getByRole("dialog", { name: "How Good Word works" });
    await expect(tour).toBeVisible();
    await expect(tour).toContainText("1 of 4");
    await expect(tour.getByRole("heading", { name: "Add what you'd recommend" })).toBeFocused();
    await expectNoViolations(page);

    for (const [step, heading] of [
      [2, "Put in a good word"],
      [3, "Bring your friends"],
      [4, "Save it for later"],
    ] as const) {
      await tour.getByRole("button", { name: "Next tip" }).click();
      await expect(tour).toContainText(`${step} of 4`);
      await expect(tour.getByRole("heading", { name: heading })).toBeFocused();
    }
    await tour.getByRole("button", { name: "Look around first" }).click();
    await expect(tour).toBeHidden();
    await expect.poll(async () => (await admin().from("profiles").select("milestones").eq("user_id", bea.id).single()).data?.milestones).toContain("tour");

    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Good Word" }).or(page.getByRole("main"))).toBeVisible();
    await expect(tour).toBeHidden();
  });

  test("Replay the tour in Settings opens it again from the first card", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openMagicLink(page, bea, "/you/settings");
    await page.waitForURL((u) => u.pathname === "/you/settings");
    await page.getByRole("link", { name: "Replay the tour" }).click();
    const tour = page.getByRole("dialog", { name: "How Good Word works" });
    await expect(tour).toBeVisible();
    await expect(tour).toContainText("1 of 4");
    await page.keyboard.press("Escape");
    await expect(tour).toBeHidden();
    await expect(page).toHaveURL(/\/home$/);
  });
});
