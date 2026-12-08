import { test, expect } from "../fixtures";
import { reset, urls, adminLogin, portalLogin, createLetter, newSession } from "./helpers";

test.describe("Letter page states", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T07 failed letter page says it could not be delivered, with no content", async ({ page, browser }) => {
    const title = "Welcome for Alice";
    const body = "Hello Alice, welcome aboard.";

    await adminLogin(page, "/?forceFail=1");
    await createLetter(page, title, body, "Alice");
    const row = page.getByRole("row").filter({ hasText: title });
    await row.getByRole("button", { name: "Send" }).click();
    await expect(row.getByRole("cell", { name: "rendering" })).toBeVisible();

    const login = await fetch(`${urls.api}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@example.test", password: "admin-pass-1" }),
    });
    const { token } = (await login.json()) as { token: string };
    const letters = (await (await fetch(`${urls.api}/letters`, { headers: { Authorization: `Bearer ${token}` } })).json()) as { id: number; title: string }[];
    const id = letters.find((l) => l.title === title)!.id;

    const alice = await newSession(browser);
    try {
      await portalLogin(alice.page, "alice");
      // while rendering the page keeps the "being prepared" text
      await alice.page.goto(`${urls.portal}/letters/${id}`);
      await expect(alice.page.getByText("This letter is being prepared...")).toBeVisible();

      await expect(row.getByRole("cell", { name: "failed" })).toBeVisible({ timeout: 15_000 });
      await expect(alice.page.getByText("This letter could not be delivered. Please contact support.")).toBeVisible();
      await expect(alice.page.getByText("This letter is being prepared...")).toHaveCount(0);
      await expect(alice.page.getByRole("article", { name: "Letter content" })).toHaveCount(0);
      await expect(alice.page.getByText(body)).toHaveCount(0);
    } finally {
      await alice.context.close();
    }
  });
});
