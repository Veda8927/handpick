/**
 * Rate limiter with a persistent Upstash Redis backend and an in-memory
 * fallback for local development.
 *
 * How it works:
 *   - If `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set,
 *     every call goes through `@upstash/ratelimit`'s sliding-window
 *     algorithm backed by Upstash Redis. That store is shared across all
 *     serverless instances, so horizontal scaling no longer multiplies the
 *     effective limit.
 *   - Without those env vars we fall back to an in-memory `Map`. This is
 *     fine for local dev and CI because there's only one process, but it
 *     must NEVER be the only backend in production. If you deploy to
 *     multiple instances without Upstash set up, each instance has its own
 *     independent limiter and an attacker can bypass by distributing load.
 *
 * The returned Promise shape is identical regardless of backend so callers
 * don't need to branch.
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface RateLimitConfig {
  /** Unique name for this limiter (e.g. "login", "signup") */
  name: string;
  /** Max attempts within the window */
  max: number;
  /** Window length in ms */
  windowMs: number;
  /** Optional: after breach, block for this long (defaults to windowMs) */
  blockMs?: number;
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetAt: number;
  /** If blocked, ms until unblocked */
  retryAfterMs?: number;
}

// ──────────────────────────────────────────────────────────────
// Backend selection
// ──────────────────────────────────────────────────────────────

const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const useUpstash = Boolean(upstashUrl && upstashToken);

let redis: Redis | null = null;
if (useUpstash) {
  redis = new Redis({ url: upstashUrl!, token: upstashToken! });
}

// Cache `Ratelimit` instances by config name so we don't rebuild them on
// every request.
const limiterCache = new Map<string, Ratelimit>();

function getUpstashLimiter(config: RateLimitConfig): Ratelimit {
  const cached = limiterCache.get(config.name);
  if (cached) return cached;

  // Upstash's slidingWindow expects a Duration string like "15 m" or "60 s".
  // Convert ms → the largest clean unit so we don't pass fractional seconds.
  const windowSec = Math.max(1, Math.round(config.windowMs / 1000));
  const window: `${number} s` = `${windowSec} s`;

  const limiter = new Ratelimit({
    redis: redis!,
    limiter: Ratelimit.slidingWindow(config.max, window),
    analytics: false,
    prefix: `rl:${config.name}`,
  });
  limiterCache.set(config.name, limiter);
  return limiter;
}

// ──────────────────────────────────────────────────────────────
// In-memory fallback (dev / CI only)
// ──────────────────────────────────────────────────────────────

type Bucket = { hits: number[]; blockedUntil?: number };
const memoryStore = new Map<string, Bucket>();

let lastPrune = Date.now();
function maybePrune() {
  const now = Date.now();
  if (now - lastPrune < 60_000) return;
  lastPrune = now;
  const hour = 60 * 60 * 1000;
  for (const [key, bucket] of memoryStore.entries()) {
    const recent = bucket.hits.filter((t) => now - t < hour);
    if (recent.length === 0 && !bucket.blockedUntil) memoryStore.delete(key);
    else bucket.hits = recent;
  }
}

function memoryRateLimit(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  maybePrune();
  const key = `${config.name}:${identifier}`;
  const now = Date.now();
  const bucket = memoryStore.get(key) ?? { hits: [] };

  if (bucket.blockedUntil && bucket.blockedUntil > now) {
    return {
      ok: false,
      remaining: 0,
      resetAt: bucket.blockedUntil,
      retryAfterMs: bucket.blockedUntil - now,
    };
  }

  bucket.hits = bucket.hits.filter((t) => now - t < config.windowMs);

  if (bucket.hits.length >= config.max) {
    const blockDuration = config.blockMs ?? config.windowMs;
    bucket.blockedUntil = now + blockDuration;
    memoryStore.set(key, bucket);
    return {
      ok: false,
      remaining: 0,
      resetAt: bucket.blockedUntil,
      retryAfterMs: blockDuration,
    };
  }

  bucket.hits.push(now);
  bucket.blockedUntil = undefined;
  memoryStore.set(key, bucket);

  return {
    ok: true,
    remaining: config.max - bucket.hits.length,
    resetAt: now + config.windowMs,
  };
}

// ──────────────────────────────────────────────────────────────
// Public API
// ──────────────────────────────────────────────────────────────

/**
 * Check + record a rate-limited hit. Call this on every request you want
 * to throttle. Returns `{ ok: false }` when the caller has exceeded the
 * configured limit, with a `retryAfterMs` to tell them how long to wait.
 */
export async function rateLimit(
  identifier: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  if (useUpstash && redis) {
    try {
      const limiter = getUpstashLimiter(config);
      const result = await limiter.limit(identifier);
      const resetAt = result.reset;
      const retryAfterMs = result.success ? undefined : Math.max(0, resetAt - Date.now());
      return {
        ok: result.success,
        remaining: result.remaining,
        resetAt,
        retryAfterMs,
      };
    } catch (err) {
      // Never let a Redis outage 500 the app. Fall back to in-memory so
      // the caller still gets some protection, and log loudly so ops can
      // see the degradation.
      console.error("rateLimit: Upstash error, falling back to memory:", err);
      return memoryRateLimit(identifier, config);
    }
  }

  return memoryRateLimit(identifier, config);
}

/**
 * Synchronous in-memory rate-limit check. Preserved for test code that
 * needs a purely local, blocking API. Production callers should use the
 * async `rateLimit` above.
 */
export function rateLimitSync(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  return memoryRateLimit(identifier, config);
}

/**
 * Pre-configured limiters for auth and mutation flows.
 *
 * Login: 5 failed attempts per 15 minutes per (email + IP pair), then blocked 15 min.
 * Signup: 3 attempts per hour per IP.
 * Password reset: 1 attempt per hour per email — tighter than signup to slow
 *   down account-takeover probing.
 * Booking: 5 booking creations per 10 minutes per (user + IP).
   * Rating: 10 rating submissions per hour per user.
   * Service mutations: 30 add/update/delete calls per hour per provider.
   * Provider/admin mutations: broad authenticated throttles for dashboard and
   *   moderation actions that can otherwise be replayed quickly.
   */
export const AUTH_LIMITS = {
  login: { name: "login", max: 5, windowMs: 15 * 60_000, blockMs: 15 * 60_000 },
  signup: { name: "signup", max: 3, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  passwordReset: { name: "pwreset", max: 1, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  booking: { name: "booking", max: 5, windowMs: 10 * 60_000, blockMs: 10 * 60_000 },
  bookingCancel: { name: "booking_cancel", max: 5, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  rating: { name: "rating", max: 10, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  serviceMutation: { name: "service_mut", max: 30, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  providerSubmitReview: { name: "provider_submit_review", max: 5, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  favoriteMutation: { name: "favorite_mut", max: 60, windowMs: 60 * 60_000, blockMs: 10 * 60_000 },
  reviewResponse: { name: "review_response", max: 10, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  guaranteeToggle: { name: "guarantee_toggle", max: 10, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  providerBookingAction: { name: "provider_booking_action", max: 30, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  adminAction: { name: "admin_action", max: 60, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  sdkToken: { name: "sdk_token", max: 10, windowMs: 10 * 60_000, blockMs: 10 * 60_000 },
} as const satisfies Record<string, RateLimitConfig>;

/**
 * Test-only helper — wipes all in-memory rate-limit state. This does NOT
 * touch Upstash; tests that hit Upstash should use isolated keys instead.
 */
export function resetAllRateLimits(): void {
  memoryStore.clear();
  limiterCache.clear();
}

/**
 * Format a retry-after duration for user-facing messages.
 */
export function formatRetryAfter(ms: number): string {
  const minutes = Math.ceil(ms / 60_000);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.ceil(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

/**
 * Whether Upstash Redis is configured and in use. Useful for health
 * endpoints and observability.
 */
export function isRateLimitPersistent(): boolean {
  return useUpstash;
}
