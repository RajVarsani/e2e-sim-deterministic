import { test, expect } from "../fixtures";
import { reset, adminLogin, createLetter } from "./helpers";

test.describe("Bulk publish", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T02 Publish selected letters at once", async ({ page }) => {
    await adminLogin(page);
    for (const t of ["Bulk one", "Bulk two", "Bulk three"]) {
      await createLetter(page, t, `Body of ${t}`, "Alice");
      await expect(page.getByRole("cell", { name: t, exact: true })).toBeVisible();
    }
    const publishSelected = page.getByRole("button", { name: "Publish selected" });
    await expect(publishSelected).toBeDisabled();

    await page.getByRole("checkbox", { name: "Select Bulk one" }).check();
    await page.getByRole("checkbox", { name: "Select Bulk two" }).check();
    await page.getByRole("checkbox", { name: "Select Bulk three" }).check();
    await page.getByRole("checkbox", { name: "Select Bulk three" }).uncheck();
    await expect(publishSelected).toBeEnabled();
    await publishSelected.click();

    await expect(page.getByRole("status")).toHaveText("Published 2 letters");
    await expect(publishSelected).toBeDisabled();
    for (const t of ["Bulk one", "Bulk two"]) {
      const row = page.locator("tr").filter({ hasText: t });
      await expect(row).toContainText("delivered");
      await expect(row.getByRole("checkbox")).toHaveCount(0);
    }
    const third = page.locator("tr").filter({ hasText: "Bulk three" });
    await expect(third).toContainText("draft");
    await expect(page.getByRole("checkbox", { name: "Select Bulk three" })).not.toBeChecked();
  });
});
