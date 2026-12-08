import { test, expect } from "../fixtures";
import { reset, urls, portalLogin } from "./helpers";

test.describe("Inbox search", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T06 Search letters filters the inbox by title", async ({ page }) => {
    const r = await fetch(`${urls.api}/test/seed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        letters: ["Quarterly Report", "Holiday Notice", "report card"].map((title) => ({
          title, body: `Body of ${title}`, recipientEmail: "alice@example.test", status: "ready",
        })),
      }),
    });
    expect(r.status).toBe(201);

    await portalLogin(page, "alice");
    const links = page.getByRole("table").getByRole("link");
    await expect(links).toHaveCount(3);

    const search = page.getByLabel("Search letters");
    await search.pressSequentially("REPORT");
    await expect(links).toHaveCount(2);
    await expect(page.getByRole("link", { name: "Quarterly Report" })).toBeVisible();
    await expect(page.getByRole("link", { name: "report card" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Holiday Notice" })).toHaveCount(0);

    await search.fill("zzz");
    await expect(page.getByRole("cell", { name: "No letters match your search." })).toBeVisible();
    await expect(links).toHaveCount(0);

    await search.fill("");
    await expect(links).toHaveCount(3);
    await expect(page.getByText("No letters match your search.")).toHaveCount(0);
  });
});
