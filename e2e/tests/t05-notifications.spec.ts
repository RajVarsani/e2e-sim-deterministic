import { test, expect } from "../fixtures";
import { reset, urls, portalLogin } from "./helpers";

async function seed(letters: { title: string; body: string; recipientEmail: string; status?: "draft" | "delivered" | "ready" }[]) {
  const r = await fetch(`${urls.api}/test/seed`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ letters }) });
  expect(r.status).toBe(201);
}

test.describe("Portal notifications", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T05 Unread ready letters are counted and badged until opened", async ({ page }) => {
    await seed([
      { title: "First letter", body: "One", recipientEmail: "alice@example.test", status: "delivered" },
      { title: "Second letter", body: "Two", recipientEmail: "alice@example.test", status: "delivered" },
      { title: "Draft letter", body: "Three", recipientEmail: "alice@example.test", status: "draft" },
    ]);
    await portalLogin(page, "alice");
    await expect(page.getByText("Notifications (2)")).toBeVisible();
    const first = page.getByRole("row").filter({ hasText: "First letter" });
    await expect(first.getByText("New", { exact: true })).toBeVisible();
    await expect(page.getByText("New", { exact: true })).toHaveCount(2);

    await page.getByRole("link", { name: "First letter" }).click();
    await expect(page.getByRole("article", { name: "Letter content" })).toHaveText("One");
    await expect(page.getByText("Notifications (1)")).toBeVisible();
    await page.getByRole("link", { name: "Back to inbox" }).click();
    await expect(page.getByRole("row").filter({ hasText: "First letter" }).getByText("New", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("row").filter({ hasText: "Second letter" }).getByText("New", { exact: true })).toBeVisible();
    await expect(page.getByText("Notifications (1)")).toBeVisible();
  });

  test("T05 API: inbox read flag set by opening a ready letter", async ({ request }) => {
    await seed([{ title: "Ready one", body: "B", recipientEmail: "alice@example.test", status: "delivered" }]);
    const login = await request.post(`${urls.api}/auth/login`, { data: { email: "alice@example.test", password: "alice-pass-1" } });
    const headers = { Authorization: `Bearer ${((await login.json()) as { token: string }).token}` };
    const list = (await (await request.get(`${urls.api}/inbox`, { headers })).json()) as { id: number; read: boolean }[];
    expect(list.map((l) => l.read)).toEqual([false]);
    const one = (await (await request.get(`${urls.api}/inbox/${list[0].id}`, { headers })).json()) as { read: boolean };
    expect(one.read).toBe(true);
    const after = (await (await request.get(`${urls.api}/inbox`, { headers })).json()) as { read: boolean }[];
    expect(after.map((l) => l.read)).toEqual([true]);
  });
});
