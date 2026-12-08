import { test, expect } from "../fixtures";
import { reset, urls, adminLogin, createLetter } from "./helpers";

test.describe("Whitespace-only fields", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test.use({ expectedErrors: ["Title is required", "Body is required"] });

  test("T16 Admin form shows the API error, keeps values, clears on next save", async ({ page }) => {
    await adminLogin(page);
    const form = page.getByRole("form", { name: "Compose letter" });

    await createLetter(page, "   ", "Some body", "Alice");
    await expect(page.getByRole("alert")).toHaveText("Title is required");
    await expect(form.getByLabel("Body")).toHaveValue("Some body");
    await expect(form.getByLabel("Title")).toHaveValue("   ");
    await expect(page.getByText("Nothing here yet. Compose your first letter above.")).toBeVisible();

    await form.getByLabel("Title").fill("Real title");
    await form.getByLabel("Body").fill("  \n ");
    await form.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByRole("alert")).toHaveText("Body is required");
    await expect(form.getByLabel("Title")).toHaveValue("Real title");

    await form.getByLabel("Body").fill("Real body");
    await form.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("row").filter({ hasText: "Real title" })).toBeVisible();
  });

  test("T16 API trims on create and update, rejects empty after trim", async ({ request }) => {
    const login = await request.post(`${urls.api}/auth/login`, { data: { email: "admin@example.test", password: "admin-pass-1" } });
    const headers = { Authorization: `Bearer ${((await login.json()) as { token: string }).token}` };
    const base = { title: "T", body: "B", recipientId: 2 };

    const bad = await request.post(`${urls.api}/letters`, { headers, data: { ...base, title: "   " } });
    expect(bad.status()).toBe(400);
    expect(await bad.json()).toEqual({ error: "Title is required" });
    const badBody = await request.post(`${urls.api}/letters`, { headers, data: { ...base, body: " \t " } });
    expect(badBody.status()).toBe(400);
    expect(await badBody.json()).toEqual({ error: "Body is required" });

    const ok = await request.post(`${urls.api}/letters`, { headers, data: { ...base, title: "  Hi  ", body: " Yo " } });
    expect(ok.status()).toBe(201);
    const letter = (await ok.json()) as { id: number; title: string; body: string };
    expect([letter.title, letter.body]).toEqual(["Hi", "Yo"]);

    const put = await request.put(`${urls.api}/letters/${letter.id}`, { headers, data: { title: " New " } });
    expect(((await put.json()) as { title: string; body: string }).title).toBe("New");
    const putBad = await request.put(`${urls.api}/letters/${letter.id}`, { headers, data: { title: "  " } });
    expect(putBad.status()).toBe(400);
    expect(await putBad.json()).toEqual({ error: "Title is required" });
    const putBadBody = await request.put(`${urls.api}/letters/${letter.id}`, { headers, data: { body: "  " } });
    expect(putBadBody.status()).toBe(400);
    expect(await putBadBody.json()).toEqual({ error: "Body is required" });
  });
});
