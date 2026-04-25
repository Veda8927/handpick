import { chromium } from "@playwright/test";
import { createTestUser, deleteTestUser } from "../e2e/fixtures/users";

(async () => {
  const user = await createTestUser("customer", "-dbgdel");
  console.log("Created:", user.email);

  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  page.on("framenavigated", (f) => { if (f === page.mainFrame()) console.log("NAV:", f.url()); });
  page.on("response", (r) => { if (r.request().method() === "POST") console.log("POST RESPONSE:", r.status(), r.url()); });

  // Login
  await page.goto("http://localhost:3000/login");
  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', user.password);
  await page.click('button[type="submit"]:has-text("Sign in")');
  await page.waitForLoadState("domcontentloaded");
  await new Promise((r) => setTimeout(r, 500));
  console.log("After login:", page.url());

  // Go to settings
  await page.goto("http://localhost:3000/account/settings");
  console.log("Settings loaded:", page.url());

  // Open delete dialog
  await page.getByTestId("open-delete").click();
  console.log("Dialog opened");

  // Type wrong confirmation
  await page.getByTestId("delete-confirmation").fill("delete");
  console.log("Typed delete");

  // Submit
  await page.getByTestId("confirm-delete").click();
  console.log("Submitted");
  await new Promise((r) => setTimeout(r, 3000));
  console.log("Final URL:", page.url());

  await browser.close();
  await deleteTestUser(user.id);
})();
