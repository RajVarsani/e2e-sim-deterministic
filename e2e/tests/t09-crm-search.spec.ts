import { test, expect } from "../fixtures";
import { reset, urls, portalLogin, signIn } from "./helpers";

test.describe("CRM client search", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("Search clients filters by name or email, case-insensitive, and shows an empty state", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.getByRole("button", { name: "Connect your CRM" }).click();
    await signIn(page, "crm.user@example.test", "crm-pass-1");
    await page.getByRole("button", { name: "Allow" }).click();
    await expect(page).toHaveURL(new RegExp(`^${urls.portal}/`));

    const clients = page.getByRole("list", { name: "CRM clients" });
    await expect(clients.getByRole("listitem")).toHaveCount(3);

    const search = page.getByLabel("Search clients");
    await search.fill("JORDAN");
    await expect(clients.getByRole("listitem")).toHaveCount(1);
    await expect(clients).toContainText("Jordan Lee");

    await search.fill("sam.patel");
    await expect(clients.getByRole("listitem")).toHaveCount(1);
    await expect(clients).toContainText("Sam Patel");

    await search.fill("zzz-no-match");
    await expect(page.getByText("No clients found.")).toBeVisible();
    await expect(clients.getByRole("listitem")).toHaveCount(0);

    await search.fill("");
    await expect(clients.getByRole("listitem")).toHaveCount(3);
    await expect(page.getByText("No clients found.")).toHaveCount(0);
  });

  test("API: q filters case-insensitively, no q returns all, other users see none", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.getByRole("button", { name: "Connect your CRM" }).click();
    await signIn(page, "crm.user@example.test", "crm-pass-1");
    await page.getByRole("button", { name: "Allow" }).click();
    await expect(page.getByRole("list", { name: "CRM clients" }).getByRole("listitem")).toHaveCount(3);

    const login = async (email: string, password: string) =>
      ((await (await fetch(`${urls.api}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) })).json()) as { token: string }).token;
    const get = async (token: string, q?: string) =>
      (await (await fetch(`${urls.api}/crm/clients${q === undefined ? "" : `?q=${encodeURIComponent(q)}`}`, { headers: { Authorization: `Bearer ${token}` } })).json()) as { name: string }[];

    const alice = await login("alice@example.test", "alice-pass-1");
    expect((await get(alice)).length).toBe(3);
    expect((await get(alice, "RILEY")).map((c) => c.name)).toEqual(["Riley Chen"]);
    expect((await get(alice, "nobody-matches")).length).toBe(0);
    const bob = await login("bob@example.test", "bob-pass-1");
    expect((await get(bob)).length).toBe(0);
  });
});
