import { test, expect } from "../fixtures";
import { reset, adminLogin, urls } from "./helpers";

async function adminHeaders(request: import("@playwright/test").APIRequestContext) {
  const r = await request.post(`${urls.api}/auth/login`, { data: { email: "admin@example.test", password: "admin-pass-1" } });
  return { Authorization: `Bearer ${(await r.json()).token}` };
}

async function seedDelivered(title: string, body: string) {
  const r = await fetch(`${urls.api}/test/seed`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ letters: [{ title, body, recipientEmail: "alice@example.test", status: "delivered" }] }),
  });
  expect(r.status).toBe(201);
}

test.describe("Published letters are read-only", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("published row has Duplicate and no Edit; Duplicate makes an editable, sendable draft", async ({ page }) => {
    await seedDelivered("Sent letter", "Sent body");
    await adminLogin(page);
    const row = page.getByRole("row").filter({ hasText: "Sent letter" });
    await expect(row.getByRole("button", { name: "Edit" })).toHaveCount(0);
    await row.getByRole("button", { name: "Duplicate" }).click();

    const copy = page.getByRole("row").filter({ hasText: "Copy of Sent letter" });
    await expect(copy.getByRole("cell", { name: "draft", exact: true })).toBeVisible();
    await expect(copy.getByRole("cell", { name: "Alice Portal" })).toBeVisible();
    await expect(copy.getByRole("button", { name: "Duplicate" })).toHaveCount(0);
    await copy.getByRole("button", { name: "Edit" }).click();
    await expect(page.getByLabel("Body")).toHaveValue("Sent body");
    await page.getByLabel("Body").fill("Changed body");
    await page.getByRole("button", { name: "Save changes" }).click();

    await copy.getByRole("button", { name: "Send" }).click();
    await expect(copy.getByRole("cell", { name: "delivered" })).toBeVisible({ timeout: 15_000 });
    await expect(copy.getByRole("button", { name: "Edit" })).toHaveCount(0);
    const original = page.getByRole("row").filter({ has: page.getByRole("cell", { name: "Sent letter", exact: true }) });
    await expect(original.getByRole("cell", { name: "delivered" })).toBeVisible();
    await expect(original.getByRole("button", { name: "Edit" })).toHaveCount(0);
  });

  test("API: PUT on a published letter is 409, on a draft it still works", async ({ request }) => {
    await seedDelivered("Locked", "Locked body");
    const headers = await adminHeaders(request);
    const list = (await (await request.get(`${urls.api}/letters`, { headers })).json()) as { id: number; title: string; body: string }[];
    const locked = list.find((l) => l.title === "Locked")!;

    const put = await request.put(`${urls.api}/letters/${locked.id}`, { headers, data: { body: "Sneaky" } });
    expect(put.status()).toBe(409);
    expect(await put.json()).toEqual({ error: "Published letters cannot be edited" });
    const after = await (await request.get(`${urls.api}/letters/${locked.id}`, { headers })).json();
    expect(after.body).toBe("Locked body");

    const draft = await (await request.post(`${urls.api}/letters`, { headers, data: { title: "D", body: "B", recipientId: 2 } })).json();
    const ok = await request.put(`${urls.api}/letters/${draft.id}`, { headers, data: { body: "B2" } });
    expect(ok.status()).toBe(200);
    expect((await ok.json()).body).toBe("B2");
  });
});
