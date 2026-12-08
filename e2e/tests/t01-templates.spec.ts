import { test, expect } from "../fixtures";
import { reset, urls, adminLogin, createLetter } from "./helpers";

test.describe("Letter templates", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T01 Save a template, reload, start a letter from it", async ({ page }) => {
    await adminLogin(page);
    const form = page.getByRole("form", { name: "Compose letter" });
    await form.getByLabel("Title").fill("Welcome pack");
    await form.getByLabel("Body").fill("Hello and welcome aboard.");
    await form.getByRole("button", { name: "Save as template" }).click();
    await expect(page.getByRole("status")).toHaveText("Template saved");

    await page.reload();
    const select = page.getByLabel("Template");
    await expect(select.getByRole("option")).toHaveText(["Start from scratch", "Welcome pack"]);
    await select.selectOption({ label: "Welcome pack" });
    await expect(form.getByLabel("Title")).toHaveValue("Welcome pack");
    await expect(form.getByLabel("Body")).toHaveValue("Hello and welcome aboard.");
    await expect(form.getByLabel("Recipient")).toHaveValue("");

    await select.selectOption({ label: "Start from scratch" });
    await expect(form.getByLabel("Title")).toHaveValue("");
    await expect(form.getByLabel("Body")).toHaveValue("");

    await select.selectOption({ label: "Welcome pack" });
    await createLetter(page, "Welcome pack", "Hello and welcome aboard.", "Alice");
    await expect(page.getByRole("row").filter({ hasText: "Welcome pack" })).toBeVisible();
  });

  test("T01 API templates: admin only, create, list, delete, reset", async ({ request }) => {
    const login = async (email: string, password: string) =>
      ((await (await request.post(`${urls.api}/auth/login`, { data: { email, password } })).json()) as { token: string }).token;
    const admin = { Authorization: `Bearer ${await login("admin@example.test", "admin-pass-1")}` };
    const alice = { Authorization: `Bearer ${await login("alice@example.test", "alice-pass-1")}` };

    expect((await request.get(`${urls.api}/templates`, { headers: alice })).status()).toBe(403);
    expect((await request.post(`${urls.api}/templates`, { headers: admin, data: { name: "x" } })).status()).toBe(400);
    const created = await request.post(`${urls.api}/templates`, { headers: admin, data: { name: "A", title: "T", body: "B" } });
    expect(created.status()).toBe(201);
    const { id } = (await created.json()) as { id: number };
    expect(await (await request.get(`${urls.api}/templates`, { headers: admin })).json()).toEqual([{ id, name: "A", title: "T", body: "B" }]);
    expect((await request.delete(`${urls.api}/templates/${id}`, { headers: admin })).status()).toBe(200);
    expect(await (await request.get(`${urls.api}/templates`, { headers: admin })).json()).toEqual([]);

    await request.post(`${urls.api}/templates`, { headers: admin, data: { name: "A", title: "T", body: "B" } });
    await reset();
    const admin2 = { Authorization: `Bearer ${await login("admin@example.test", "admin-pass-1")}` };
    expect(await (await request.get(`${urls.api}/templates`, { headers: admin2 })).json()).toEqual([]);
  });
});
