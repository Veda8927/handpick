import { test, expect } from "@playwright/test";
import { createTestUser, deleteTestUser, TestUser } from "./fixtures/users";
import { login, expectLoggedIn, expectLoginError, logout, resetRateLimits } from "./fixtures/page-helpers";

test.describe("Auth — login + signup", () => {
  let user: TestUser;

  test.beforeAll(async () => {
    user = await createTestUser("customer");
  });

  test.afterAll(async () => {
    await deleteTestUser(user.id);
  });

  // Clear session cookies between tests so middleware doesn't bounce us away from /login
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
    await resetRateLimits();
  });

  test("login page renders", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /sign in to your account/i })).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
  });

  test("login with correct credentials succeeds", async ({ page }) => {
    await login(page, user.email, user.password);
    await expectLoggedIn(page);
  });

  test("login with wrong password shows generic error (no field leak)", async ({ page }) => {
    await login(page, user.email, "wrongpassword123");
    await expectLoginError(page, /invalid email or password/i);
    // Must NOT reveal that email exists
    const html = await page.content();
    expect(html).not.toContain("User not found");
    expect(html).not.toContain("Email not confirmed");
  });

  test("login with nonexistent email shows same generic error", async ({ page }) => {
    await login(page, "nobody+doesnotexist@handpick.test", "whatever123");
    await expectLoginError(page, /invalid email or password/i);
  });

  test("login page shows Forgot password link", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("link", { name: /forgot password/i })).toBeVisible();
  });

  test("protected route redirects to login when unauthenticated", async ({ page }) => {
    await logout(page);
    await page.goto("/account", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?next=/);
  });

  test("authenticated user is redirected away from /login", async ({ page }) => {
    await login(page, user.email, user.password);
    await expectLoggedIn(page);
    // Middleware should kick an authenticated user off /login to home
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL("http://localhost:3000/", { timeout: 10_000 });
  });

  test("next param is preserved through login", async ({ page }) => {
    await logout(page);
    await page.goto("/account/settings", { waitUntil: "domcontentloaded" });
    // Bounced to /login?next=/account/settings
    await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Fsettings/);
    await login(page, user.email, user.password);
    // After login, redirected to the original target
    await expect(page).toHaveURL("http://localhost:3000/account/settings");
  });

  test("open-redirect protection blocks external URLs in next param", async ({ page }) => {
    await page.goto("/login?next=https://evil.com", { waitUntil: "domcontentloaded" });
    await login(page, user.email, user.password);
    // After successful login, the `next` param should be stripped (not starting with single /)
    // and user should land on home. Host must be localhost.
    await expect(page).toHaveURL(/^http:\/\/localhost:3000\/?($|\?)/, { timeout: 10_000 });
  });

  test("open-redirect protection blocks protocol-relative URLs", async ({ page }) => {
    await page.goto("/login?next=//evil.com", { waitUntil: "domcontentloaded" });
    await login(page, user.email, user.password);
    await expect(page).toHaveURL(/^http:\/\/localhost:3000\/?($|\?)/, { timeout: 10_000 });
  });
});

test.describe("Auth — password reset", () => {
  test("forgot password page renders", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.getByRole("heading", { name: /reset your password/i })).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });

  test("forgot password always redirects to sent=1 (no enumeration)", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });
    await page.waitForSelector('input[name="email"]', { state: "visible" });
    await page.waitForTimeout(200);
    await page.fill('input[name="email"]', "someone+nobody@handpick.test");
    await page.click('button[type="submit"]:has-text("Send reset link")');
    await expect(page).toHaveURL(/\/forgot-password\?sent=1/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: /check your email/i })).toBeVisible();
  });

  test("reset page handles expired link gracefully", async ({ page }) => {
    await page.goto("/reset-password");
    // With no recovery token in URL hash, should show "Link expired"
    await expect(page.getByRole("heading", { name: /link expired/i })).toBeVisible({
      timeout: 5000,
    });
  });
});

test.describe("Auth — rate limiting", () => {
  let rlUser: TestUser;

  test.beforeAll(async () => {
    rlUser = await createTestUser("customer", "-rl");
  });

  test.afterAll(async () => {
    await deleteTestUser(rlUser.id);
  });

  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
    await resetRateLimits();
  });

  test("6th failed login attempt is rate-limited", async ({ page }) => {
    test.setTimeout(90_000); // 6 login attempts × ~10s = ~60s + buffer
    // AUTH_LIMITS.login = 5/15min. After 5 bad attempts we get blocked.
    for (let i = 0; i < 5; i++) {
      await login(page, rlUser.email, "wrongpassword123");
      await expect(page).toHaveURL(/\/login\?error=/, { timeout: 10_000 });
    }
    // 6th attempt — should show rate limit message
    await login(page, rlUser.email, "wrongpassword123");
    await expect(page).toHaveURL(/\/login\?error=/, { timeout: 10_000 });
    const errorText = page.locator("div.bg-red-50").first();
    await expect(errorText).toContainText(/too many attempts/i);
  });
});
