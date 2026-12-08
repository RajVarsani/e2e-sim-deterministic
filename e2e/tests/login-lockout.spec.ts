import { test, expect } from "../fixtures";
import { reset, urls, signIn } from "./helpers";

const LOCKED = "Too many attempts. Try again in 10 minutes.";

const login = (email: string, password: string) =>
  fetch(`${urls.api}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });

test.describe("Login lockout", () => {
  test.use({ expectedErrors: ["Invalid email or password", LOCKED] });

  test.beforeEach(async () => {
    await reset();
  });

  test("T20 API: locks after 5 failures even with the right password, success resets, test reset clears", async () => {
    for (let i = 0; i < 5; i++) expect((await login("alice@example.test", "nope")).status).toBe(401);
    const locked = await login("alice@example.test", "alice-pass-1");
    expect(locked.status).toBe(429);
    expect(await locked.json()).toEqual({ error: LOCKED });

    // other emails are unaffected
    expect((await login("bob@example.test", "bob-pass-1")).status).toBe(200);

    // a success before the limit resets the counter
    for (let i = 0; i < 4; i++) expect((await login("bob@example.test", "nope")).status).toBe(401);
    expect((await login("bob@example.test", "bob-pass-1")).status).toBe(200);
    for (let i = 0; i < 4; i++) expect((await login("bob@example.test", "nope")).status).toBe(401);
    expect((await login("bob@example.test", "bob-pass-1")).status).toBe(200);

    await reset();
    expect((await login("alice@example.test", "alice-pass-1")).status).toBe(200);
  });

  test("T20 Admin shows the lockout message; one wrong password still says invalid", async ({ page }) => {
    await page.goto(urls.admin);
    await signIn(page, "admin@example.test", "wrong-pass");
    await expect(page.getByRole("alert")).toHaveText("Invalid email or password");
    for (let i = 0; i < 4; i++) await login("admin@example.test", "wrong-pass");
    await page.getByLabel("Password").fill("admin-pass-1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert")).toHaveText(LOCKED);
  });

  test("T20 Portal shows the lockout message", async ({ page }) => {
    await page.goto(urls.portal);
    for (let i = 0; i < 5; i++) await login("alice@example.test", "wrong-pass");
    await signIn(page, "alice@example.test", "alice-pass-1");
    await expect(page.getByRole("alert")).toHaveText(LOCKED);
  });
});
