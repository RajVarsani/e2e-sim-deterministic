import { test, expect } from "../fixtures";
import { reset, urls, adminLogin, portalLogin, createLetter, newSession } from "./helpers";

async function token(email: string, password: string) {
  const r = await fetch(`${urls.api}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  return ((await r.json()) as { token: string }).token;
}
async function seed(status: string) {
  const r = await fetch(`${urls.api}/test/seed`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ letters: [{ title: `Seeded ${status}`, body: "Seeded body", recipientEmail: "alice@example.test", status }] }),
  });
  expect(r.status).toBe(201);
}

test.describe("Delivered status", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("Finished letters show delivered in admin and portal and only delivered ones open", async ({ page, browser }) => {
    await adminLogin(page);
    await createLetter(page, "Status letter", "Status body", "Alice");
    const row = page.getByRole("row").filter({ hasText: "Status letter" });
    await row.getByRole("button", { name: "Send" }).click();
    await expect(row.getByRole("cell", { name: "delivered" })).toBeVisible({ timeout: 15_000 });
    await expect(row.getByRole("cell", { name: "ready" })).toHaveCount(0);

    const alice = await newSession(browser);
    try {
      await portalLogin(alice.page, "alice");
      const prow = alice.page.getByRole("row").filter({ hasText: "Status letter" });
      await expect(prow.getByRole("cell", { name: "delivered" })).toBeVisible();
      await prow.getByRole("link", { name: "Status letter" }).click();
      await expect(alice.page.getByRole("article", { name: "Letter content" })).toHaveText("Status body");
    } finally {
      await alice.context.close();
    }
  });

  test("API: /test/seed accepts delivered and the ready alias; /letters and /inbox report delivered", async () => {
    await seed("delivered");
    await seed("ready");
    const admin = await token("admin@example.test", "admin-pass-1");
    const letters = (await (await fetch(`${urls.api}/letters`, { headers: { Authorization: `Bearer ${admin}` } })).json()) as { status: string }[];
    expect(letters.map((l) => l.status)).toEqual(["delivered", "delivered"]);
    const alice = await token("alice@example.test", "alice-pass-1");
    const inbox = (await (await fetch(`${urls.api}/inbox`, { headers: { Authorization: `Bearer ${alice}` } })).json()) as { status: string; content: string | null }[];
    expect(inbox.map((l) => l.status)).toEqual(["delivered", "delivered"]);
    expect(inbox.map((l) => l.content)).toEqual(["Seeded body", "Seeded body"]);
  });
});
