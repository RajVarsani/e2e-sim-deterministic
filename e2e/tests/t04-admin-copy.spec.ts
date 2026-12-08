import { test, expect } from "../fixtures";
import { reset, adminLogin } from "./helpers";

test.describe("Admin copy", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T04 empty table, compose form and tab title use the new copy", async ({ page }) => {
    await adminLogin(page);
    await expect(page).toHaveTitle("Letter Studio");
    await expect(page.getByRole("heading", { name: "Compose letter" })).toBeVisible();
    await expect(page.getByRole("form", { name: "Compose letter" }).getByRole("button", { name: "Save draft" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Nothing here yet. Compose your first letter above.", exact: true })).toBeVisible();
  });
});
