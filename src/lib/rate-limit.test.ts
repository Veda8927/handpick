import { describe, it, expect } from "vitest";
import { rateLimitSync as rateLimit, formatRetryAfter, AUTH_LIMITS } from "./rate-limit";

describe("rateLimit", () => {
  it("allows requests up to max", () => {
    const cfg = { name: "allow_max", max: 3, windowMs: 60_000 };
    const id = "user1";
    expect(rateLimit(id, cfg).ok).toBe(true);
    expect(rateLimit(id, cfg).ok).toBe(true);
    expect(rateLimit(id, cfg).ok).toBe(true);
  });

  it("blocks the request that exceeds max", () => {
    const cfg = { name: "block_exceed", max: 2, windowMs: 60_000 };
    const id = "user2";
    expect(rateLimit(id, cfg).ok).toBe(true);
    expect(rateLimit(id, cfg).ok).toBe(true);
    const blocked = rateLimit(id, cfg);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it("remaining count decreases correctly", () => {
    const cfg = { name: "remaining", max: 5, windowMs: 60_000 };
    const id = "user3";
    expect(rateLimit(id, cfg).remaining).toBe(4);
    expect(rateLimit(id, cfg).remaining).toBe(3);
    expect(rateLimit(id, cfg).remaining).toBe(2);
  });

  it("resets after the window expires", async () => {
    const cfg = { name: "window_reset", max: 1, windowMs: 50 };
    const id = "user4";
    expect(rateLimit(id, cfg).ok).toBe(true);
    expect(rateLimit(id, cfg).ok).toBe(false);
    await new Promise((r) => setTimeout(r, 100));
    expect(rateLimit(id, cfg).ok).toBe(true);
  });

  it("isolates buckets by identifier", () => {
    const cfg = { name: "isolate_id", max: 1, windowMs: 60_000 };
    expect(rateLimit("userA", cfg).ok).toBe(true);
    expect(rateLimit("userB", cfg).ok).toBe(true);
    expect(rateLimit("userA", cfg).ok).toBe(false);
    expect(rateLimit("userB", cfg).ok).toBe(false);
  });

  it("isolates buckets by config name (same id, different purpose)", () => {
    const id = "shared_id";
    const loginCfg = { name: "iso_login", max: 1, windowMs: 60_000 };
    const signupCfg = { name: "iso_signup", max: 1, windowMs: 60_000 };
    expect(rateLimit(id, loginCfg).ok).toBe(true);
    expect(rateLimit(id, signupCfg).ok).toBe(true);
    // Both first hits allowed even though identifier is the same
  });

  it("uses custom blockMs when provided", () => {
    const cfg = { name: "custom_block", max: 1, windowMs: 100, blockMs: 5000 };
    const id = "user5";
    rateLimit(id, cfg);
    const blocked = rateLimit(id, cfg);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThanOrEqual(4900);
    expect(blocked.retryAfterMs).toBeLessThanOrEqual(5100);
  });

  it("stays blocked during block window even with new time", async () => {
    const cfg = { name: "stay_blocked", max: 1, windowMs: 50, blockMs: 500 };
    const id = "user6";
    rateLimit(id, cfg);
    rateLimit(id, cfg); // triggers block
    await new Promise((r) => setTimeout(r, 100)); // past window but still in block
    expect(rateLimit(id, cfg).ok).toBe(false);
  });
});

describe("AUTH_LIMITS preset config", () => {
  it("login: 5 attempts per 15 minutes", () => {
    expect(AUTH_LIMITS.login.max).toBe(5);
    expect(AUTH_LIMITS.login.windowMs).toBe(15 * 60_000);
  });

  it("signup: 3 attempts per hour", () => {
    expect(AUTH_LIMITS.signup.max).toBe(3);
    expect(AUTH_LIMITS.signup.windowMs).toBe(60 * 60_000);
  });

  it("password reset: 1 attempt per hour (tighter than signup)", () => {
    expect(AUTH_LIMITS.passwordReset.max).toBe(1);
    expect(AUTH_LIMITS.passwordReset.windowMs).toBe(60 * 60_000);
  });
});

describe("formatRetryAfter", () => {
  it("formats under an hour in minutes (plural)", () => {
    expect(formatRetryAfter(5 * 60_000)).toBe("5 minutes");
  });

  it("formats 1 minute (singular)", () => {
    expect(formatRetryAfter(30_000)).toBe("1 minute");
  });

  it("formats over an hour (plural)", () => {
    expect(formatRetryAfter(2 * 60 * 60_000)).toBe("2 hours");
  });

  it("formats 1 hour at the exact boundary", () => {
    expect(formatRetryAfter(60 * 60_000)).toBe("1 hour");
  });

  it("rounds up into hours bucket past the boundary", () => {
    expect(formatRetryAfter(60 * 60_000 + 1)).toBe("2 hours");
  });

  it("rounds up partial minutes", () => {
    expect(formatRetryAfter(61_000)).toBe("2 minutes");
  });
});
