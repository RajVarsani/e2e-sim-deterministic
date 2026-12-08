import { test, expect } from "../fixtures";
import { reset, adminLogin, portalLogin, createLetter, newSession, urls } from "./helpers";

test.describe("Delete a letter", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("Keep restores the row actions, Confirm removes the letter everywhere", async ({ page, browser }) => {
    const title = "Letter to delete";
    await adminLogin(page);
    await createLetter(page, title, "Body to delete", "Alice");
    const row = page.getByRole("row").filter({ hasText: title });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Send" }).click();
    await expect(row.getByRole("cell", { name: "delivered" })).toBeVisible({ timeout: 15_000 });

    const alice = await newSession(browser);
    try {
      await portalLogin(alice.page, "alice");
      await alice.page.getByRole("link", { name: title }).click();
      await expect(alice.page).toHaveURL(/\/letters\/[^/]+$/);
      const letterUrl = alice.page.url();
      await alice.page.goto(urls.portal);

      await row.getByRole("button", { name: "Delete" }).click();
      await expect(row.getByText("Delete this letter?")).toBeVisible();
      await expect(row.getByRole("button", { name: "Confirm delete" })).toBeVisible();
      await expect(row.getByRole("button", { name: "Edit" })).toHaveCount(0);
      await row.getByRole("button", { name: "Keep" }).click();
      await expect(row.getByText("Delete this letter?")).toHaveCount(0);
      await expect(row.getByRole("button", { name: "Duplicate" })).toBeVisible();
      await expect(row.getByRole("button", { name: "Delete" })).toBeVisible();

      await row.getByRole("button", { name: "Delete" }).click();
      await row.getByRole("button", { name: "Confirm delete" }).click();
      await expect(page.getByRole("row").filter({ hasText: title })).toHaveCount(0);
      await expect(page.getByText("Nothing here yet. Compose your first letter above.")).toBeVisible();

      await expect(alice.page.getByRole("link", { name: title })).toHaveCount(0);
      await expect(alice.page.getByText("You have no letters yet.")).toBeVisible();
      await alice.page.goto(letterUrl);
      await expect(alice.page.getByText("Letter not found")).toBeVisible();
    } finally {
      await alice.context.close();
    }
  });

  test("Deleting the letter being edited resets the form", async ({ page }) => {
    const title = "Letter being edited";
    await adminLogin(page);
    await createLetter(page, title, "Body", "Alice");
    const row = page.getByRole("row").filter({ hasText: title });
    await row.getByRole("button", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: /^Edit letter #/ })).toBeVisible();
    await row.getByRole("button", { name: "Delete" }).click();
    await row.getByRole("button", { name: "Confirm delete" }).click();
    await expect(page.getByRole("row").filter({ hasText: title })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Compose letter" })).toBeVisible();
  });
});
