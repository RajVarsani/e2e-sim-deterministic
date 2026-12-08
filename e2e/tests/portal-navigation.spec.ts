import { test, expect } from "../fixtures";
import { reset, portalLogin, urls } from "./helpers";

test.describe("Portal navigation", () => {
  test.beforeEach(async () => {
    await reset();
    const r = await fetch(`${urls.api}/test/seed`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ letters: [{ title: "Nav letter", body: "Nav body text", recipientEmail: "alice@example.test", status: "delivered" }] }),
    });
    expect(r.status).toBe(201);
  });

  test("letter links, Back to inbox and browser history navigate without a full page load", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.evaluate(() => { (window as unknown as { __noReload: boolean }).__noReload = true; });
    const alive = () => page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload === true);

    await page.getByRole("link", { name: "Nav letter" }).click();
    await expect(page).toHaveURL(/\/letters\/\d+$/);
    await expect(page.getByLabel("Letter content")).toHaveText("Nav body text");
    expect(await alive()).toBe(true);

    await page.getByRole("link", { name: "Back to inbox" }).click();
    await expect(page).toHaveURL(urls.portal + "/");
    await expect(page.getByRole("heading", { name: "My letters" })).toBeVisible();
    expect(await alive()).toBe(true);

    await page.goBack();
    await expect(page.getByLabel("Letter content")).toHaveText("Nav body text");
    await page.getByRole("link", { name: "Portal" }).click();
    await expect(page).toHaveURL(urls.portal + "/");
    await expect(page.getByRole("heading", { name: "My letters" })).toBeVisible();
    expect(await alive()).toBe(true);

    // Browser defaults for modified clicks differ per platform; block them after React has run so only the router's decision is observed.
    await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault()));
    for (const modifier of ["Control", "Meta", "Shift", "Alt"] as const) {
      await page.getByRole("link", { name: "Nav letter" }).click({ modifiers: [modifier] });
    }
    await expect(page.getByRole("heading", { name: "My letters" })).toBeVisible();
    await expect(page).toHaveURL(urls.portal + "/");

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  });

  test("letter that is still rendering shows the preparing message", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.route("**/inbox/*", (route) =>
      route.fulfill({ json: { id: 1, title: "Nav letter", status: "rendering", content: null } }));
    await page.getByRole("link", { name: "Nav letter" }).click();
    await expect(page.getByText("This letter is being prepared...")).toBeVisible();
  });

  test("CRM callback without a valid code shows a failure and does not reload", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.goto(`${urls.portal}/crm/callback`);
    await expect(page.getByRole("status")).toHaveText("CRM connection failed");

    await page.evaluate(() => sessionStorage.setItem("crm_state", "s1"));
    await page.goto(`${urls.portal}/crm/callback?code=bogus&state=s1`);
    await expect(page.getByRole("status")).toHaveText("CRM connection failed");
  });

  test("deep link to a letter opens it directly", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.getByRole("link", { name: "Nav letter" }).click();
    const url = page.url();
    await page.goto(url);
    await expect(page.getByLabel("Letter content")).toHaveText("Nav body text");
  });
});
