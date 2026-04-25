import { test, expect } from "@playwright/test";
import { createTestUser, deleteTestUser, getUser, TestUser } from "./fixtures/users";
import { login, expectLoggedIn, logout, resetRateLimits } from "./fixtures/page-helpers";

test.describe("Account deactivation (soft)", () => {
  let customer: TestUser;

  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
    await resetRateLimits();
    customer = await createTestUser("customer", "-deact");
  });

  test.afterEach(async () => {
    try {
      await deleteTestUser(customer.id);
    } catch {
      /* already deleted */
    }
  });

  test("settings page renders with danger zone", async ({ page }) => {
    await login(page, customer.email, customer.password);
    await expectLoggedIn(page);
    await page.goto("/account/settings", { waitUntil: "domcontentloaded" });
    // Wait for hydration: danger zone heading visible = page is interactive
    await page.getByRole("heading", { name: /danger zone/i }).waitFor({ state: "visible", timeout: 10_000 });
    // Extra beat for React server action bindings inside modals to hydrate
    await page.waitForTimeout(1000);
    await expect(page.getByRole("heading", { name: /danger zone/i })).toBeVisible();
    await expect(page.getByTestId("open-deactivate")).toBeVisible();
    await expect(page.getByTestId("open-delete")).toBeVisible();
  });

  test("deactivate flow marks account + signs out + blocks future login", async ({ page }) => {
    test.setTimeout(60_000);
    await login(page, customer.email, customer.password);
    await page.goto("/account/settings", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: /danger zone/i }).waitFor({ state: "visible", timeout: 10_000 });
    await page.waitForTimeout(1000);

    await page.getByTestId("open-deactivate").click();
    const textarea = page.locator('textarea[name="reason"]');
    try {
      await textarea.waitFor({ state: "visible", timeout: 2_000 });
    } catch {
      await page.getByTestId("open-deactivate").click();
      await textarea.waitFor({ state: "visible", timeout: 10_000 });
    }

    await textarea.fill("Testing deactivation");
    await page.waitForTimeout(500);

    // Submit + wait for navigation in one step
    await Promise.all([
      page.waitForURL(/\/login\?message=/, { timeout: 20_000 }),
      page.getByTestId("confirm-deactivate").click(),
    ]);

    // DB state: deactivated_at set
    const dbUser = await getUser(customer.id);
    expect(dbUser.deactivated_at).toBeTruthy();
    expect(dbUser.deactivation_reason).toBe("Testing deactivation");

    // Try to log in again → blocked
    await login(page, customer.email, customer.password);
    await expect(page).toHaveURL(/\/login\?error=/, { timeout: 10_000 });
    await expect(page.locator("div.bg-red-50").first()).toContainText(/deactivated/i);
  });

  test("customer sees customer-specific copy", async ({ page }) => {
    await login(page, customer.email, customer.password);
    await page.goto("/account/settings", { waitUntil: "domcontentloaded" });
    // Wait for hydration: danger zone heading visible = page is interactive
    await page.getByRole("heading", { name: /danger zone/i }).waitFor({ state: "visible", timeout: 10_000 });
    // Extra beat for React server action bindings inside modals to hydrate
    await page.waitForTimeout(1000);
    // Look for customer copy (mentions booking history)
    await expect(page.getByText(/booking history stays saved/i)).toBeVisible();
  });
});

test.describe("Account deactivation — provider copy", () => {
  let provider: TestUser;

  test.beforeAll(async () => {
    provider = await createTestUser("provider", "-deactp");
  });

  test.afterAll(async () => {
    await deleteTestUser(provider.id);
  });

  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
    await resetRateLimits();
  });

  test("provider sees provider-specific copy", async ({ page }) => {
    await login(page, provider.email, provider.password);
    await page.goto("/account/settings", { waitUntil: "domcontentloaded" });
    // Wait for hydration: danger zone heading visible = page is interactive
    await page.getByRole("heading", { name: /danger zone/i }).waitFor({ state: "visible", timeout: 10_000 });
    // Extra beat for React server action bindings inside modals to hydrate
    await page.waitForTimeout(1000);
    // Look for provider copy (mentions portfolio)
    await expect(page.getByText(/profile will be hidden from customers/i)).toBeVisible();
  });
});

test.describe("Account deletion (hard)", () => {
  let customer: TestUser;

  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
    await resetRateLimits();
    customer = await createTestUser("customer", "-del");
  });

  test.afterEach(async () => {
    try {
      await deleteTestUser(customer.id);
    } catch {
      /* already deleted */
    }
  });

  test("delete requires typing DELETE to confirm", async ({ page }) => {
    await login(page, customer.email, customer.password);
    await page.goto("/account/settings", { waitUntil: "domcontentloaded" });
    // Wait for hydration: danger zone heading visible = page is interactive
    await page.getByRole("heading", { name: /danger zone/i }).waitFor({ state: "visible", timeout: 10_000 });
    // Extra beat for React server action bindings inside modals to hydrate
    await page.waitForTimeout(1000);

    await page.getByTestId("open-delete").click();
    const confirmInput = page.getByTestId("delete-confirmation");
    try {
      await confirmInput.waitFor({ state: "visible", timeout: 2_000 });
    } catch {
      await page.getByTestId("open-delete").click();
      await confirmInput.waitFor({ state: "visible", timeout: 10_000 });
    }

    // Wrong confirmation
    await page.getByTestId("delete-confirmation").fill("delete");
    // Give the form action binding a tick to hydrate inside the modal
    await page.waitForTimeout(300);
    await page.getByTestId("confirm-delete").click();

    await expect(page).toHaveURL(/\/account\/settings\?error=/, { timeout: 15_000 });
    await expect(page.locator("div.bg-red-50").first()).toContainText(/type DELETE/i);

    // User should NOT be deleted
    const dbUser = await getUser(customer.id);
    expect(dbUser.marked_for_deletion_at).toBeFalsy();
  });

  test("delete with correct confirmation schedules deletion + signs out", async ({ page }) => {
    await login(page, customer.email, customer.password);
    await page.goto("/account/settings", { waitUntil: "domcontentloaded" });
    // Wait for hydration: danger zone heading visible = page is interactive
    await page.getByRole("heading", { name: /danger zone/i }).waitFor({ state: "visible", timeout: 10_000 });
    // Extra beat for React server action bindings inside modals to hydrate
    await page.waitForTimeout(1000);

    await page.getByTestId("open-delete").click();
    const confirmInput = page.getByTestId("delete-confirmation");
    try {
      await confirmInput.waitFor({ state: "visible", timeout: 2_000 });
    } catch {
      await page.getByTestId("open-delete").click();
      await confirmInput.waitFor({ state: "visible", timeout: 10_000 });
    }
    await page.getByTestId("delete-confirmation").fill("DELETE");
    await page.waitForTimeout(300);
    await page.getByTestId("confirm-delete").click();

    await expect(page).toHaveURL(/\/login\?message=/, { timeout: 15_000 });

    // DB state: both deactivated_at and marked_for_deletion_at set
    const dbUser = await getUser(customer.id);
    expect(dbUser.deactivated_at).toBeTruthy();
    expect(dbUser.marked_for_deletion_at).toBeTruthy();
    expect(dbUser.deactivation_reason).toBe("user_requested_deletion");

    // Cannot log back in
    await login(page, customer.email, customer.password);
    await expect(page).toHaveURL(/\/login\?error=/, { timeout: 10_000 });
  });
});

test.describe("Settings page — access control", () => {
  test("unauthenticated user redirected from settings", async ({ page, context }) => {
    await context.clearCookies();
    await page.goto("/account/settings", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Fsettings/, { timeout: 10_000 });
  });
});
