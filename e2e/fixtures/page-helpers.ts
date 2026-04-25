import { Page, expect } from "@playwright/test";

/**
 * Shared helpers for page interactions.
 */

/** Reset server-side rate-limit state between tests. */
export async function resetRateLimits() {
  await fetch("http://localhost:3000/api/test/reset-rate-limit", { method: "POST" }).catch(() => null);
}

/**
 * Log in. If the page is already on /login (e.g. bounced there by middleware),
 * don't navigate away — the `next` query param must survive through to submit.
 * Waits for the server-action redirect (success OR error) before returning.
 */
export async function login(page: Page, email: string, password: string) {
  const currentUrl = page.url();
  if (!currentUrl.includes("/login")) {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
  }
  // Wait for form inputs to be ready. Don't use networkidle — the page has lots
  // of lazy resources that never settle in dev mode.
  await page.waitForSelector('input[name="email"]', { state: "visible", timeout: 10_000 });
  // Give React a tick to hydrate the form's server action binding
  await page.waitForTimeout(200);
  const urlBeforeSubmit = page.url();
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]:has-text("Sign in")');
  await page
    .waitForFunction((before) => window.location.href !== before, urlBeforeSubmit, { timeout: 15_000 })
    .catch(() => null);
}

export async function expectLoggedIn(page: Page) {
  // After login, middleware redirects to home or role-specific dashboard.
  // Accept anything EXCEPT /login as "logged in".
  await expect(page).not.toHaveURL(/\/login/, { timeout: 10_000 });
}

export async function expectLoginError(page: Page, message: string | RegExp) {
  await expect(page).toHaveURL(/\/login\?error=/, { timeout: 10_000 });
  const errorText = page.locator('div.bg-red-50, [role="alert"]').first();
  await expect(errorText).toContainText(message);
}

export async function logout(page: Page) {
  // Logout happens via a form submission somewhere in the app;
  // for now we clear cookies as a fast path in tests.
  await page.context().clearCookies();
}
