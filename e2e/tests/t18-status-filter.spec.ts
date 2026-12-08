import { test, expect } from "../fixtures";
import { reset, adminLogin, urls } from "./helpers";

async function seed(letters: { title: string; status: "draft" | "delivered" }[]) {
  const r = await fetch(`${urls.api}/test/seed`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ letters: letters.map((l) => ({ ...l, body: "Body", recipientEmail: "alice@example.test" })) }),
  });
  expect(r.status).toBe(201);
}

test.describe("Filter letters by status", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("select narrows the table, All restores it, and it keeps applying while rows change", async ({ page }) => {
    await seed([{ title: "Still draft", status: "draft" }, { title: "Already sent", status: "delivered" }]);
    await adminLogin(page);
    const rows = page.getByRole("row");
    const filter = page.getByLabel("Status");
    await expect(filter.getByRole("option")).toHaveText(["All", "draft", "rendering", "delivered", "failed"]);

    await filter.selectOption("draft");
    await expect(rows.filter({ hasText: "Still draft" })).toBeVisible();
    await expect(rows.filter({ hasText: "Already sent" })).toHaveCount(0);

    await filter.selectOption("delivered");
    await expect(rows.filter({ hasText: "Already sent" })).toBeVisible();
    await expect(rows.filter({ hasText: "Still draft" })).toHaveCount(0);

    await filter.selectOption("failed");
    await expect(page.getByText("No letters with this status.")).toBeVisible();
    await expect(page.getByText("Nothing here yet.")).toHaveCount(0);

    await filter.selectOption("draft");
    await rows.filter({ hasText: "Still draft" }).getByRole("button", { name: "Send" }).click();
    await expect(rows.filter({ hasText: "Still draft" })).toHaveCount(0);
    await expect(page.getByText("No letters with this status.")).toBeVisible();

    await filter.selectOption("delivered");
    await expect(rows.filter({ hasText: "Still draft" }).getByRole("cell", { name: "delivered" })).toBeVisible({ timeout: 15_000 });
    await expect(rows.filter({ hasText: "Already sent" })).toBeVisible();

    await filter.selectOption("");
    await expect(rows.filter({ hasText: "Still draft" })).toBeVisible();
    await expect(rows.filter({ hasText: "Already sent" })).toBeVisible();
  });

  test("failed filter shows only failed letters", async ({ page }) => {
    await seed([{ title: "Good one", status: "delivered" }]);
    await adminLogin(page, "?forceFail=1");
    await page.getByRole("form", { name: "Compose letter" }).getByLabel("Title").fill("Doomed");
    await page.getByRole("form", { name: "Compose letter" }).getByLabel("Body").fill("Body");
    await page.getByRole("form", { name: "Compose letter" }).getByLabel("Recipient").selectOption({ label: "Alice Portal (alice@example.test)" });
    await page.getByRole("button", { name: "Save draft" }).click();
    const doomed = page.getByRole("row").filter({ hasText: "Doomed" });
    await doomed.getByRole("button", { name: "Send" }).click();
    await expect(doomed.getByRole("cell", { name: "failed" })).toBeVisible({ timeout: 15_000 });

    await page.getByLabel("Status").selectOption("failed");
    await expect(doomed).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "Good one" })).toHaveCount(0);
  });
});
