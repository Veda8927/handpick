import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

/**
 * These tests lock in security invariants by inspecting the source code directly.
 * They catch regressions where someone removes a security check without noticing.
 *
 * Functional tests of the actions themselves require a running Supabase instance
 * and are covered by scripts/test-auth.ts (HTTP integration tests).
 */

const actionsSrc = readFileSync(
  resolve(__dirname, "actions.ts"),
  "utf-8"
);
const callbackSrc = readFileSync(
  resolve(__dirname, "../api/auth/callback/route.ts"),
  "utf-8"
);
const providerFlowSrc = readFileSync(
  resolve(__dirname, "../../lib/provider-flow.ts"),
  "utf-8"
);

describe("GAP 1 - Generic error messages", () => {
  it("signIn returns 'Invalid email or password' (no field-specific leak)", () => {
    expect(actionsSrc).toContain("Invalid email or password");
    // Never pass raw Supabase error through for signIn
    expect(actionsSrc).not.toMatch(/login\?error=\$\{encodeURIComponent\(error\.message\)/);
  });

  it("signUp uses generic error message", () => {
    expect(actionsSrc).toContain("Unable to create account");
    expect(actionsSrc).not.toMatch(/signup\?error=\$\{encodeURIComponent\(authError\.message\)/);
  });
});

describe("GAP 2 + 6 - Rate limiting wired into auth actions", () => {
  it("signIn applies rate limit before calling Supabase", () => {
    expect(actionsSrc).toContain("await rateLimit(identifier, AUTH_LIMITS.login)");
    // Rate limit check must be BEFORE signInWithPassword
    const rlIdx = actionsSrc.indexOf("await rateLimit(identifier, AUTH_LIMITS.login)");
    const signInIdx = actionsSrc.indexOf("signInWithPassword");
    expect(rlIdx).toBeGreaterThan(-1);
    expect(signInIdx).toBeGreaterThan(-1);
    expect(rlIdx).toBeLessThan(signInIdx);
  });

  it("signIn uses (email + IP) as rate limit key to protect single accounts", () => {
    expect(actionsSrc).toContain("`${email?.toLowerCase() ?? \"noemail\"}|${ip}`");
  });

  it("signUp applies rate limit", () => {
    expect(actionsSrc).toContain("AUTH_LIMITS.signup");
  });

  it("requestPasswordReset applies rate limit", () => {
    expect(actionsSrc).toContain("AUTH_LIMITS.passwordReset");
  });
});

describe("GAP 4 - Failed attempt logging", () => {
  it("logs successful logins", () => {
    expect(actionsSrc).toContain('logLoginAttempt({ email, ip, success: true');
  });

  it("logs invalid credential attempts", () => {
    expect(actionsSrc).toMatch(/logLoginAttempt\(\{[^}]*success:\s*false[^}]*invalid_credentials/);
  });

  it("logs rate-limited attempts", () => {
    expect(actionsSrc).toMatch(/logLoginAttempt\(\{[^}]*reason:\s*"rate_limited"/);
  });

  it("logging is fire-and-forget (uses void, never awaits)", () => {
    // The calls should be wrapped with `void` so a logging failure can't
    // leak as an unhandled promise or block the auth flow
    expect(actionsSrc).toMatch(/void logLoginAttempt/);
  });

  it("logLoginAttempt swallows errors in try/catch", () => {
    expect(actionsSrc).toMatch(/async function logLoginAttempt[\s\S]*try\s*\{[\s\S]*catch[\s\S]*\}/);
    // No 's' flag needed - [\s\S] already matches newlines
  });
});

describe("GAP 7 - Session invalidation after password reset", () => {
  it("confirmPasswordReset calls admin.signOut(userId, 'others')", () => {
    expect(actionsSrc).toContain("auth.admin.signOut");
    expect(actionsSrc).toContain('"others"');
  });

  it("password reset updates session AFTER password change", () => {
    // Scope to the confirmPasswordReset function specifically, since other actions
    // (deactivate/delete) also call auth.admin.signOut.
    const fnMatch = actionsSrc.match(/export async function confirmPasswordReset[\s\S]*?\n\}/);
    expect(fnMatch).not.toBeNull();
    const fnBody = fnMatch![0];
    const updateIdx = fnBody.indexOf("supabase.auth.updateUser");
    const signOutIdx = fnBody.indexOf("auth.admin.signOut");
    expect(updateIdx).toBeGreaterThan(-1);
    expect(signOutIdx).toBeGreaterThan(-1);
    expect(updateIdx).toBeLessThan(signOutIdx);
  });
});

describe("GAP 8 - Password reset flow", () => {
  it("requestPasswordReset is exported", () => {
    expect(actionsSrc).toMatch(/export async function requestPasswordReset/);
  });

  it("confirmPasswordReset is exported", () => {
    expect(actionsSrc).toMatch(/export async function confirmPasswordReset/);
  });

  it("requestPasswordReset always redirects to sent=1 (no email enumeration)", () => {
    // The redirect URL should always be /forgot-password?sent=1 for the success
    // branch regardless of whether email exists
    expect(actionsSrc).toContain("/forgot-password?sent=1");
  });

  it("confirmPasswordReset validates password length", () => {
    expect(actionsSrc).toMatch(/password\.length\s*<\s*8/);
  });
});

describe("GAP 9 - Callback uses upsert (idempotent)", () => {
  it("callback uses upsert not select-then-insert", () => {
    expect(callbackSrc).toContain(".upsert(");
    expect(callbackSrc).not.toContain("existingUser");
  });

  it("upsert uses onConflict:id", () => {
    expect(callbackSrc).toMatch(/onConflict:\s*"id"/);
  });
});

describe("SECURITY - Open redirect protection", () => {
  it("shared redirect helper rejects next params not starting with /", () => {
    expect(providerFlowSrc).toMatch(/next\.startsWith\("\/"\)/);
  });

  it("shared redirect helper rejects protocol-relative URLs (//)", () => {
    expect(providerFlowSrc).toContain('!next.startsWith("//")');
  });
});

describe("SECURITY - Password field requirements", () => {
  it("signup form requires minLength=8", () => {
    const signupSrc = readFileSync(
      resolve(__dirname, "signup/signup-form-client.tsx"),
      "utf-8"
    );
    const passwordInputSrc = readFileSync(
      resolve(__dirname, "../../components/shared/password-strength.tsx"),
      "utf-8"
    );
    expect(signupSrc).toContain("<PasswordInput");
    expect(passwordInputSrc).toContain("minLength={8}");
  });

  it("login form requires minLength=8", () => {
    const loginSrc = readFileSync(
      resolve(__dirname, "login/login-form-client.tsx"),
      "utf-8"
    );
    expect(loginSrc).toContain("minLength={8}");
  });

  it("reset-password form requires minLength=8", () => {
    const resetSrc = readFileSync(
      resolve(__dirname, "reset-password/page.tsx"),
      "utf-8"
    );
    expect(resetSrc).toContain("minLength={8}");
  });
});
