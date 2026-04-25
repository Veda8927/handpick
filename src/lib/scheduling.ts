/**
 * Shift-based scheduling helpers.
 *
 * Everything the app does with provider hours, time slots, and booking
 * overlaps goes through this file so the timezone handling and the
 * "which shifts apply on this date" logic only exists in one place.
 *
 * Timezone strategy: the pilot is Fort Collins only, so we hardcode
 * America/Denver. When we expand we'll thread a per-provider timezone
 * through `PROVIDER_TIMEZONE` below.
 */

import type {
  PricingRule as DbPricingRule,
  ProviderScheduleException,
  ProviderWeeklyHours,
} from "@/lib/types/database";

export const PROVIDER_TIMEZONE = "America/Denver" as const;

export const SLOT_STEP_MINUTES = 30 as const;

/**
 * Day-of-week convention used throughout the schema:
 *   0 = Monday
 *   1 = Tuesday
 *   …
 *   6 = Sunday
 *
 * JavaScript's `Date.getDay()` uses Sunday = 0, so we normalize here.
 */
export function isoDayOfWeek(date: Date): number {
  const js = date.getUTCDay(); // Sun = 0 .. Sat = 6
  return (js + 6) % 7; // Mon = 0 .. Sun = 6
}

export const DAY_LABELS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const DAY_SHORT_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

// ──────────────────────────────────────────────────────────────
// Types that mirror the DB shape — kept narrow so callers can't
// depend on fields we don't guarantee.
// ──────────────────────────────────────────────────────────────

export type WeeklyShift = Pick<
  ProviderWeeklyHours,
  "day_of_week" | "shift_index" | "open_at" | "close_at" | "pricing_rule_id"
>;

export type ScheduleException = Pick<
  ProviderScheduleException,
  "exception_date" | "type" | "open_at" | "close_at" | "pricing_rule_id"
>;

export type PricingRule = Pick<DbPricingRule, "id" | "name" | "adjustment_percent">;

export interface ExistingBookingRange {
  starts_at: string; // ISO timestamp
  ends_at: string;
}

/** A single bookable time slot the customer can pick. */
export interface TimeSlot {
  /** ISO timestamp (UTC) — the value we write to the DB */
  startsAt: string;
  /** ISO timestamp (UTC) — start + duration + buffer */
  endsAt: string;
  /** Human-readable label in the provider's local time, e.g. "10:30 AM" */
  label: string;
  /** Local hour/minute for quick comparison in UI */
  localHour: number;
  localMinute: number;
  /** Pricing rule that applies (null = no adjustment) */
  pricingRuleId: string | null;
  adjustedPrice: number;
  adjustmentPercent: number;
}

// ──────────────────────────────────────────────────────────────
// Date helpers
// ──────────────────────────────────────────────────────────────

/** `"2026-04-12"` → Date at local midnight Mountain time as a UTC timestamp */
export function parseDateYMD(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Add calendar days to a YYYY-MM-DD string without involving local timezone. */
export function addDaysToYMD(ymd: string, days: number): string {
  const date = parseDateYMD(ymd);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Date → `"YYYY-MM-DD"` in Mountain time */
export function formatDateYMD(date: Date): string {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: PROVIDER_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return f.format(date);
}

function getProviderTimeParts(date: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: PROVIDER_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour") === 24 ? 0 : get("hour"),
    minute: get("minute"),
  };
}

/** Build a local Mountain-time Date from a YYYY-MM-DD + HH:MM, returning UTC. */
export function buildLocalDateTime(ymd: string, hhmm: string): Date | null {
  const [y, m, d] = ymd.split("-").map(Number);
  const [h, min] = hhmm.split(":").map(Number);

  if (
    !Number.isInteger(y) ||
    !Number.isInteger(m) ||
    !Number.isInteger(d) ||
    !Number.isInteger(h) ||
    !Number.isInteger(min)
  ) {
    return null;
  }

  const naiveUtc = Date.UTC(y, m - 1, d, h, min, 0);

  // Search a timezone-offset-sized window around the naive timestamp. Returning
  // null is intentional for spring-forward wall times like 02:30 that do not
  // exist in America/Denver.
  for (let offsetMinutes = -14 * 60; offsetMinutes <= 14 * 60; offsetMinutes += 15) {
    const candidate = new Date(naiveUtc + offsetMinutes * 60_000);
    const local = getProviderTimeParts(candidate);
    if (
      local.year === y &&
      local.month === m &&
      local.day === d &&
      local.hour === h &&
      local.minute === min
    ) {
      return candidate;
    }
  }

  return null;
}

/** Format a UTC Date as a local clock time in Mountain time */
export function formatTimeLocal(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: PROVIDER_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/** "HH:MM:SS" → total minutes */
export function hhmmssToMinutes(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

/** Total minutes since midnight → "HH:MM" */
export function minutesToHHMM(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// ──────────────────────────────────────────────────────────────
// Slot generation
// ──────────────────────────────────────────────────────────────

interface GenerateSlotsInput {
  /** YYYY-MM-DD date (local to the provider) */
  date: string;
  /** Service duration in minutes */
  serviceDurationMins: number;
  /** Optional buffer-after in minutes (from provider_services) */
  bufferAfterMins?: number;
  /** Base price from the service row */
  basePrice: number;
  /** Rows from provider_weekly_hours */
  weeklyHours: WeeklyShift[];
  /** Rows from provider_schedule_exceptions */
  exceptions: ScheduleException[];
  /** Provider's pricing rules keyed by id */
  pricingRules: Record<string, PricingRule>;
  /** Existing pending + confirmed bookings for this provider that might
   *  overlap the day */
  existingBookings: ExistingBookingRange[];
  /** Current time — slots that start in the past are filtered out */
  now?: Date;
}

/**
 * Given a provider's weekly schedule and any one-off exceptions, return
 * every valid 30-minute start time for a service on the given date.
 *
 * Rules:
 *   - If the date has an exception with type='closed', return [].
 *   - If the date has an exception with type='custom_hours', use those.
 *   - Otherwise use the weekly shifts for that day of week.
 *   - A slot is valid if `start + duration + buffer <= close_at` and no
 *     existing booking overlaps `[start, start + duration + buffer)`.
 *   - Slots in the past are filtered out relative to `now`.
 *   - Pricing rule comes from the exception if present, else the shift.
 */
export function generateTimeSlots(input: GenerateSlotsInput): TimeSlot[] {
  const {
    date,
    serviceDurationMins,
    bufferAfterMins = 0,
    basePrice,
    weeklyHours,
    exceptions,
    pricingRules,
    existingBookings,
    now = new Date(),
  } = input;

  const effectiveDuration = serviceDurationMins + bufferAfterMins;
  const slots: TimeSlot[] = [];

  // Build the list of active shifts for this specific date.
  const exception = exceptions.find((e) => e.exception_date === date);
  let effectiveShifts: Array<{
    open_at: string;
    close_at: string;
    pricingRuleId: string | null;
  }>;

  if (exception?.type === "closed") {
    return [];
  }

  if (exception?.type === "custom_hours" && exception.open_at && exception.close_at) {
    effectiveShifts = [
      {
        open_at: exception.open_at,
        close_at: exception.close_at,
        pricingRuleId: exception.pricing_rule_id,
      },
    ];
  } else {
    const dow = isoDayOfWeek(parseDateYMD(date));
    effectiveShifts = weeklyHours
      .filter((s) => s.day_of_week === dow)
      .sort((a, b) => a.shift_index - b.shift_index)
      .map((s) => ({
        open_at: s.open_at,
        close_at: s.close_at,
        pricingRuleId: s.pricing_rule_id,
      }));
  }

  if (effectiveShifts.length === 0) return [];

  // Pre-compute existing bookings as UTC millisecond ranges for O(n*m) overlap
  // check. For a single-day page this is tiny.
  const existingRanges = existingBookings.map((b) => ({
    start: new Date(b.starts_at).getTime(),
    end: new Date(b.ends_at).getTime(),
  }));

  for (const shift of effectiveShifts) {
    const openMinutes = hhmmssToMinutes(shift.open_at);
    const closeMinutes = hhmmssToMinutes(shift.close_at);

    const rule =
      shift.pricingRuleId != null ? pricingRules[shift.pricingRuleId] : null;
    const adjustmentPercent = rule?.adjustment_percent ?? 0;
    const adjustedPrice =
      Math.round(basePrice * (1 + adjustmentPercent / 100) * 100) / 100;

    // Round starting cursor up to the next slot boundary relative to open.
    let cursor = openMinutes;

    while (cursor + effectiveDuration <= closeMinutes) {
      const hhmm = minutesToHHMM(cursor);
      const startsAt = buildLocalDateTime(date, hhmm);
      if (!startsAt) {
        cursor += SLOT_STEP_MINUTES;
        continue;
      }
      const endsAt = new Date(startsAt.getTime() + effectiveDuration * 60_000);

      // Skip past slots.
      if (startsAt.getTime() >= now.getTime()) {
        // Overlap check — anything existing that intersects [start, end) is blocking.
        const startMs = startsAt.getTime();
        const endMs = endsAt.getTime();
        const overlaps = existingRanges.some(
          (r) => r.start < endMs && r.end > startMs
        );

        if (!overlaps) {
          const [h, m] = hhmm.split(":").map(Number);
          slots.push({
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
            label: formatTimeLocal(startsAt),
            localHour: h,
            localMinute: m,
            pricingRuleId: shift.pricingRuleId,
            adjustedPrice,
            adjustmentPercent,
          });
        }
      }

      cursor += SLOT_STEP_MINUTES;
    }
  }

  // Sort by start time so multi-shift days interleave properly.
  slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return slots;
}

/**
 * Cheap "is this date bookable at all" check — used by the date picker to
 * grey out days with zero eligible slots without running the full slot
 * generation. We still run it server-side for the authoritative answer.
 */
export function isDateBookable(input: {
  date: string;
  weeklyHours: WeeklyShift[];
  exceptions: ScheduleException[];
}): boolean {
  const exception = input.exceptions.find((e) => e.exception_date === input.date);
  if (exception?.type === "closed") return false;
  if (exception?.type === "custom_hours") return true;

  const dow = isoDayOfWeek(parseDateYMD(input.date));
  return input.weeklyHours.some((s) => s.day_of_week === dow);
}
