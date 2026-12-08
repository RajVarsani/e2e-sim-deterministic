import { test, expect } from "../fixtures";
import { reset, urls, portalLogin, signIn } from "./helpers";

async function connect(page: Parameters<typeof portalLogin>[0], signedInAtCrm: boolean) {
  await page.getByRole("button", { name: "Connect your CRM" }).click();
  if (!signedInAtCrm) await signIn(page, "crm.user@example.test", "crm-pass-1");
  await page.getByRole("button", { name: "Allow" }).click();
  await expect(page).toHaveURL(new RegExp(`^${urls.portal}/`));
  await expect(page.getByRole("status")).toHaveText("Your CRM is connected");
}

test.describe("CRM disconnect", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T10 Disconnect CRM hides clients, shows Connect CRM, and reconnecting works", async ({ page }) => {
    await portalLogin(page, "alice");
    await expect(page.getByRole("button", { name: "Disconnect CRM" })).toHaveCount(0);
    await connect(page, false);
    await expect(page.getByRole("list", { name: "CRM clients" }).getByRole("listitem")).toHaveCount(4);

    await page.getByRole("button", { name: "Disconnect CRM" }).click();
    await expect(page.getByRole("button", { name: "Connect your CRM" })).toBeVisible();
    await expect(page.getByRole("list", { name: "CRM clients" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Disconnect CRM" })).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveCount(0);

    // the disconnect persists across a reload
    await page.reload();
    await expect(page.getByRole("button", { name: "Connect your CRM" })).toBeVisible();

    await connect(page, true);
    await expect(page.getByRole("list", { name: "CRM clients" }).getByRole("listitem")).toHaveCount(4);
    await expect(page.getByRole("button", { name: "Disconnect CRM" })).toBeVisible();
  });
});
