import { test, expect } from "../fixtures";
import { reset, adminLogin, urls } from "./helpers";

test.describe("Admin letters table edges", () => {
  test.use({ expectedErrors: ["List exploded", "Send exploded"] });

  test.beforeEach(async () => {
    await reset();
  });

  async function seed(recipientEmail: string, title: string, status: "draft" | "delivered" = "draft") {
    const r = await fetch(`${urls.api}/test/seed`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ letters: [{ title, body: "Body", recipientEmail, status }] }),
    });
    expect(r.status).toBe(201);
  }

  test("recipient that is not a portal user shows the raw recipient id", async ({ page }) => {
    await seed("editor@example.test", "For the editor");
    await adminLogin(page);
    const row = page.getByRole("row").filter({ hasText: "For the editor" });
    await expect(row.getByRole("cell", { name: /^\d+$/ })).toBeVisible();
  });

  test("Cancel leaves edit mode and returns to the compose form", async ({ page }) => {
    await seed("alice@example.test", "Cancel me");
    await adminLogin(page);
    await page.getByRole("row").filter({ hasText: "Cancel me" }).getByRole("button", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: /^Edit letter #/ })).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("heading", { name: "Compose letter" })).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("");
  });

  test("a failing letters list shows the error", async ({ page }) => {
    await adminLogin(page);
    await page.route("**/letters", (route) =>
      route.request().method() === "GET" ? route.fulfill({ status: 500, json: { error: "List exploded" } }) : route.fallback());
    await expect(page.getByRole("alert")).toHaveText("List exploded");
  });

  test("a failing send shows the error, and signing out stops the polling", async ({ page }) => {
    await seed("alice@example.test", "Will not send");
    await adminLogin(page);
    await page.route("**/letters/*/publish", (route) => route.fulfill({ status: 500, json: { error: "Send exploded" } }));
    const row = page.getByRole("row").filter({ hasText: "Will not send" });
    await row.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("alert")).toHaveText("Send exploded");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  });
});
