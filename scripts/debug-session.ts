import { chromium } from "@playwright/test";
import { createTestUser, deleteTestUser } from "../e2e/fixtures/users";

(async () => {
  const user = await createTestUser("customer", "-debug");
  console.log("Created:", user.email);

  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  await page.goto("http://localhost:3000/login");
  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', user.password);
  await page.click('button[type="submit"]:has-text("Sign in")');
  await page.waitForLoadState("networkidle");

  console.log("After login URL:", page.url());
  const cookies = await ctx.cookies();
  console.log(
    "Auth cookies:",
    cookies
      .filter((c) => c.name.includes("sb-") || c.name.includes("auth"))
      .map((c) => ({ name: c.name, valueLen: c.value.length }))
  );

  await page.goto("http://localhost:3000/login");
  await page.waitForLoadState("networkidle");
  console.log("After visit /login URL:", page.url());

  await page.goto("http://localhost:3000/account/settings");
  await page.waitForLoadState("networkidle");
  console.log("After visit /account/settings URL:", page.url());

  await browser.close();
  await deleteTestUser(user.id);
  console.log("Cleaned up");
})();
