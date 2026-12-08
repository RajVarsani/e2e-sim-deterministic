import { test, expect } from "../fixtures";
import { reset, urls, signIn, adminLogin, createLetter } from "./helpers";

async function token(request: import("@playwright/test").APIRequestContext, email: string, password: string) {
  const r = await request.post(`${urls.api}/auth/login`, { data: { email, password } });
  return { Authorization: `Bearer ${(await r.json()).token}` };
}

test.describe("Editor role", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T13 editor drafts and edits letters in admin but cannot send", async ({ page }) => {
    await page.goto(urls.admin);
    await signIn(page, "editor@example.test", "editor-pass-1");
    await expect(page.getByRole("heading", { name: "Letter Studio" })).toBeVisible();
    await expect(page.getByText("Eddie Editor (editor)")).toBeVisible();

    await createLetter(page, "Draft by Eddie", "Body one", "Alice");
    const row = page.getByRole("row").filter({ hasText: "Draft by Eddie" });
    await expect(row.getByRole("cell", { name: "draft", exact: true })).toBeVisible();
    await expect(row.getByRole("button", { name: "Edit" })).toBeVisible();
    await expect(row.getByRole("button", { name: "Send" })).toHaveCount(0);
    await expect(row.getByRole("button", { name: "Resend" })).toHaveCount(0);
    await expect(row.getByRole("button", { name: "Delete" })).toHaveCount(0);

    await row.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Title").fill("Draft by Eddie v2");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("row").filter({ hasText: "Draft by Eddie v2" })).toBeVisible();
  });

  test("T13 admin header shows role and keeps the Send button", async ({ page }) => {
    await adminLogin(page);
    await expect(page.getByText("Admin User (admin)")).toBeVisible();
    await createLetter(page, "Admin draft", "Body", "Alice");
    await expect(page.getByRole("row").filter({ hasText: "Admin draft" }).getByRole("button", { name: "Send" })).toBeVisible();
  });

  test("T13 API: editor publish is 403, editor can list and create, portal is forbidden", async ({ request }) => {
    const editor = await token(request, "editor@example.test", "editor-pass-1");
    const admin = await token(request, "admin@example.test", "admin-pass-1");
    const alice = await token(request, "alice@example.test", "alice-pass-1");

    const created = await request.post(`${urls.api}/letters`, { headers: editor, data: { title: "T", body: "B", recipientId: 2 } });
    expect(created.status()).toBe(201);
    const id = (await created.json()).id;
    expect((await request.get(`${urls.api}/letters`, { headers: editor })).status()).toBe(200);
    expect((await request.get(`${urls.api}/letters/${id}`, { headers: editor })).status()).toBe(200);
    expect((await request.get(`${urls.api}/users`, { headers: editor })).status()).toBe(200);
    expect((await request.get(`${urls.api}/templates`, { headers: editor })).status()).toBe(200);
    expect((await request.put(`${urls.api}/letters/${id}`, { headers: editor, data: { title: "T2" } })).status()).toBe(200);

    const denied = await request.post(`${urls.api}/letters/${id}/publish`, { headers: editor });
    expect(denied.status()).toBe(403);
    expect(await denied.json()).toEqual({ error: "Only admins can publish" });
    expect((await request.get(`${urls.api}/letters/${id}`, { headers: admin })).status()).toBe(200);
    expect((await (await request.get(`${urls.api}/letters/${id}`, { headers: admin })).json()).published).toBe(false);

    expect((await request.post(`${urls.api}/letters/${id}/publish`, { headers: admin })).status()).toBe(200);
    expect((await request.get(`${urls.api}/letters`, { headers: alice })).status()).toBe(403);
  });

  test.describe("portal user in admin", () => {
    test.use({ expectedErrors: ["This account cannot sign in here"] });
    test("T13 portal users still cannot sign in to admin", async ({ page }) => {
      await page.goto(urls.admin);
      await signIn(page, "alice@example.test", "alice-pass-1");
      await expect(page.getByRole("alert")).toHaveText("This account cannot sign in here");
      await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    });
  });
});
