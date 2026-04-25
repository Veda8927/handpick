import { chromium } from "@playwright/test";
import { createTestUser, deleteTestUser } from "../e2e/fixtures/users";

(async () => {
  const user = await createTestUser("customer", "-dbglogin");
  console.log("Created:", user.email);

  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) console.log("NAV:", frame.url());
  });

  await page.goto("http://localhost:3000/login");
  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', "WRONGPASSWORD123");
  await page.click('button[type="submit"]:has-text("Sign in")');

  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => null);
  console.log("Final URL:", page.url());
  const html = await page.content();
  console.log("Has 'Invalid email or password':", html.includes("Invalid email or password"));
  console.log("Has 'Sign in to your account':", html.includes("Sign in to your account"));

  await browser.close();
  await deleteTestUser(user.id);
})();
