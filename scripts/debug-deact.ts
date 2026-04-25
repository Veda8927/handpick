import { chromium } from "@playwright/test";
import { createTestUser, deleteTestUser } from "../e2e/fixtures/users";

(async () => {
  const user = await createTestUser("customer", "-dbgdeact");
  console.log("Created:", user.email);

  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  page.on("framenavigated", (f) => { if (f === page.mainFrame()) console.log("NAV:", f.url()); });
  page.on("request", (r) => { if (r.method() === "POST") console.log("POST:", r.url()); });
  page.on("response", (r) => { if (r.request().method() === "POST") console.log("POST RESPONSE:", r.status(), r.url()); });

  await page.goto("http://localhost:3000/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('input[name="email"]', { state: "visible" });
  await page.waitForTimeout(300);
  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', user.password);
  await page.click('button[type="submit"]:has-text("Sign in")');
  await page.waitForTimeout(2000);
  console.log("After login:", page.url());

  await page.goto("http://localhost:3000/account/settings", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);

  console.log("About to click Deactivate");
  await page.getByTestId("open-deactivate").click();
  await page.waitForTimeout(500);
  console.log("Textarea visible?", await page.locator('textarea[name="reason"]').isVisible());

  await page.locator('textarea[name="reason"]').fill("Test reason");
  await page.waitForTimeout(300);
  console.log("About to click Confirm Deactivate");
  await page.getByTestId("confirm-deactivate").click();
  await page.waitForTimeout(5000);
  console.log("Final:", page.url());

  await browser.close();
  try { await deleteTestUser(user.id); } catch {}
})();
