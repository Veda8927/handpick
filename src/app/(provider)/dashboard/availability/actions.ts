"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import { addDaysToYMD, buildLocalDateTime, DAY_LABELS } from "@/lib/scheduling";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/;
const MAX_SHIFTS_PER_DAY = 3;

function timeToMinutes(value: string): number {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

async function getCallerProviderId() {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" as const };

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" as const };

  return { providerId: provider.id as string, adminDb };
}

/**
 * Replace the provider's entire weekly schedule. The UI sends all 7 days at
 * once so we wipe + re-insert in a single transaction.
 */
export async function saveWeeklyHours(
  shifts: Array<{
    day_of_week: number;
    shift_index: number;
    open_at: string;
    close_at: string;
    pricing_rule_id: string | null;
    discount_percent?: number;
  }>
) {
  const ctx = await getCallerProviderId();
  if ("error" in ctx) return ctx;
  const { providerId, adminDb } = ctx;

  // Validate every shift before writing anything.
  const countsByDay = new Map<number, number>();
  const shiftsByDay = new Map<number, typeof shifts>();
  const seenShiftKeys = new Set<string>();
  for (const s of shifts) {
    if (!Number.isInteger(s.day_of_week) || s.day_of_week < 0 || s.day_of_week > 6) {
      return { error: "Invalid day of week" };
    }
    if (!Number.isInteger(s.shift_index) || s.shift_index < 0 || s.shift_index >= MAX_SHIFTS_PER_DAY) {
      return { error: `Shift index must be 0–${MAX_SHIFTS_PER_DAY - 1}` };
    }
    if (!TIME_RE.test(s.open_at) || !TIME_RE.test(s.close_at)) {
      return { error: "Invalid time format" };
    }
    if (timeToMinutes(s.open_at) >= timeToMinutes(s.close_at)) {
      return {
        error: `${DAY_LABELS[s.day_of_week]}: close time must be after open time.`,
      };
    }
    const key = `${s.day_of_week}:${s.shift_index}`;
    if (seenShiftKeys.has(key)) {
      return { error: `${DAY_LABELS[s.day_of_week]} has duplicate shift rows.` };
    }
    seenShiftKeys.add(key);
    countsByDay.set(s.day_of_week, (countsByDay.get(s.day_of_week) ?? 0) + 1);
    shiftsByDay.set(s.day_of_week, [...(shiftsByDay.get(s.day_of_week) ?? []), s]);
  }
  for (const [dow, count] of countsByDay) {
    if (count > MAX_SHIFTS_PER_DAY) {
      return {
        error: `${DAY_LABELS[dow]}: at most ${MAX_SHIFTS_PER_DAY} shifts per day.`,
      };
    }
  }
  for (const [dow, dayShifts] of shiftsByDay) {
    const sorted = [...dayShifts].sort(
      (a, b) => timeToMinutes(a.open_at) - timeToMinutes(b.open_at)
    );
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1];
      const current = sorted[i];
      if (timeToMinutes(current.open_at) < timeToMinutes(prev.close_at)) {
        return {
          error: `${DAY_LABELS[dow]}: shifts cannot overlap.`,
        };
      }
    }
  }

  // ── Resolve discount_percent → pricing_rule_id ──
  // Collect unique non-zero discount percentages and find/create matching rules.
  const discountPercents = new Set(
    shifts
      .map((s) => s.discount_percent ?? 0)
      .filter((p) => p > 0 && p <= 50)
  );

  const ruleByPercent = new Map<number, string>();

  if (discountPercents.size > 0) {
    // Fetch existing rules for this provider
    const { data: existingRules } = await adminDb
      .from("pricing_rules")
      .select("id, name, adjustment_percent")
      .eq("provider_id", providerId);

    const existingByPercent = new Map(
      (existingRules ?? []).map((r) => [Math.abs(r.adjustment_percent as number), r.id as string])
    );

    for (const pct of discountPercents) {
      if (existingByPercent.has(pct)) {
        ruleByPercent.set(pct, existingByPercent.get(pct)!);
      } else {
        // Create a new pricing rule for this discount
        const { data: created, error: createErr } = await adminDb
          .from("pricing_rules")
          .insert({
            provider_id: providerId,
            name: `${pct}% discount`,
            adjustment_percent: -pct,
          })
          .select("id")
          .maybeSingle();
        if (createErr || !created) {
          console.error("Failed to create pricing rule:", createErr);
          return { error: "Something went wrong saving discounts. Please try again." };
        }
        ruleByPercent.set(pct, created.id as string);
      }
    }
  }

  // If any pricing_rule_id was passed directly, verify it belongs to this provider.
  const directRuleIds = Array.from(
    new Set(
      shifts.map((s) => s.pricing_rule_id).filter((x): x is string => !!x)
    )
  );
  if (directRuleIds.length > 0) {
    const { data: rules } = await adminDb
      .from("pricing_rules")
      .select("id")
      .eq("provider_id", providerId)
      .in("id", directRuleIds);
    const okIds = new Set((rules ?? []).map((r) => r.id as string));
    for (const id of directRuleIds) {
      if (!okIds.has(id)) return { error: "Invalid pricing rule" };
    }
  }

  // Wipe the old rows then insert the new ones. No referential integrity
  // issue — bookings don't reference provider_weekly_hours rows directly.
  const { error: deleteErr } = await adminDb
    .from("provider_weekly_hours")
    .delete()
    .eq("provider_id", providerId);
  if (deleteErr) {
    console.error("saveWeeklyHours delete failed:", deleteErr);
    return { error: "Something went wrong. Please try again." };
  }

  if (shifts.length > 0) {
    const rows = shifts.map((s) => {
      // Resolve the pricing_rule_id: use discount_percent lookup first, then explicit ID
      const discPct = s.discount_percent ?? 0;
      const resolvedRuleId = discPct > 0
        ? (ruleByPercent.get(discPct) ?? s.pricing_rule_id)
        : s.pricing_rule_id;

      return {
        provider_id: providerId,
        day_of_week: s.day_of_week,
        shift_index: s.shift_index,
        open_at: s.open_at,
        close_at: s.close_at,
        pricing_rule_id: resolvedRuleId,
      };
    });
    const { error: insertErr } = await adminDb
      .from("provider_weekly_hours")
      .insert(rows);
    if (insertErr) {
      console.error("saveWeeklyHours insert failed:", insertErr);
      return { error: "Something went wrong. Please try again." };
    }
  }

  revalidatePath("/dashboard/availability");
  return { success: true };
}

// ───────────────────────────────────────────────────────────────
// Pricing rules
// ───────────────────────────────────────────────────────────────

export async function createPricingRule(input: {
  name: string;
  adjustment_percent: number;
}) {
  const ctx = await getCallerProviderId();
  if ("error" in ctx) return ctx;
  const { providerId, adminDb } = ctx;

  const name = input.name.trim();
  if (name.length < 1 || name.length > 40) {
    return { error: "Name must be 1–40 characters." };
  }
  if (
    !Number.isInteger(input.adjustment_percent) ||
    input.adjustment_percent < -50 ||
    input.adjustment_percent > 100
  ) {
    return { error: "Adjustment must be a whole number between -50 and 100." };
  }

  const { data, error } = await adminDb
    .from("pricing_rules")
    .insert({
      provider_id: providerId,
      name,
      adjustment_percent: input.adjustment_percent,
    })
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.message?.includes("duplicate key")) {
      return { error: "You already have a rule with that name." };
    }
    console.error("createPricingRule failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  revalidatePath("/dashboard/availability");
  return { success: true, id: data?.id as string | undefined };
}

export async function updatePricingRule(
  ruleId: string,
  input: { name: string; adjustment_percent: number }
) {
  const ctx = await getCallerProviderId();
  if ("error" in ctx) return ctx;
  const { providerId, adminDb } = ctx;

  const name = input.name.trim();
  if (name.length < 1 || name.length > 40) {
    return { error: "Name must be 1–40 characters." };
  }
  if (
    !Number.isInteger(input.adjustment_percent) ||
    input.adjustment_percent < -50 ||
    input.adjustment_percent > 100
  ) {
    return { error: "Adjustment must be a whole number between -50 and 100." };
  }

  const { error } = await adminDb
    .from("pricing_rules")
    .update({ name, adjustment_percent: input.adjustment_percent, updated_at: new Date().toISOString() })
    .eq("id", ruleId)
    .eq("provider_id", providerId);
  if (error) {
    console.error("updatePricingRule failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath("/dashboard/availability");
  return { success: true };
}

export async function deletePricingRule(ruleId: string) {
  const ctx = await getCallerProviderId();
  if ("error" in ctx) return ctx;
  const { providerId, adminDb } = ctx;

  const { error } = await adminDb
    .from("pricing_rules")
    .delete()
    .eq("id", ruleId)
    .eq("provider_id", providerId);
  if (error) {
    console.error("deletePricingRule failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath("/dashboard/availability");
  return { success: true };
}

// ───────────────────────────────────────────────────────────────
// Schedule exceptions
// ───────────────────────────────────────────────────────────────

export async function upsertException(input: {
  date: string;
  type: "closed" | "custom_hours";
  open_at?: string | null;
  close_at?: string | null;
  pricing_rule_id?: string | null;
  notes?: string | null;
}) {
  const ctx = await getCallerProviderId();
  if ("error" in ctx) return ctx;
  const { providerId, adminDb } = ctx;

  if (!DATE_RE.test(input.date)) return { error: "Invalid date" };
  if (input.type !== "closed" && input.type !== "custom_hours") {
    return { error: "Invalid exception type" };
  }

  let openAt: string | null = null;
  let closeAt: string | null = null;
  if (input.type === "custom_hours") {
    if (!input.open_at || !input.close_at) {
      return { error: "Custom hours need both an open and close time." };
    }
    if (!TIME_RE.test(input.open_at) || !TIME_RE.test(input.close_at)) {
      return { error: "Invalid time format" };
    }
    if (timeToMinutes(input.open_at) >= timeToMinutes(input.close_at)) {
      return { error: "Close time must be after open time." };
    }
    openAt = input.open_at;
    closeAt = input.close_at;
  }

  // If closing a day, refuse when there's an existing pending/confirmed
  // booking on it — the overlap constraint takes care of new bookings, but
  // this gives the provider a clear error instead of an obscure DB message.
  if (input.type === "closed") {
    const dayStart = buildLocalDateTime(input.date, "00:00");
    const dayEnd = buildLocalDateTime(addDaysToYMD(input.date, 1), "00:00");
    if (!dayStart || !dayEnd) return { error: "Invalid date" };

    const { data: liveBookings } = await adminDb
      .from("bookings")
      .select("id")
      .eq("provider_id", providerId)
      .in("status", ["pending", "confirmed"])
      .gte("starts_at", dayStart.toISOString())
      .lt("starts_at", dayEnd.toISOString())
      .limit(1);
    if ((liveBookings ?? []).length > 0) {
      return {
        error:
          "You have a pending or confirmed booking on that day. Cancel or decline the booking first before closing it.",
      };
    }
  }

  // Verify the pricing rule, if set, belongs to this provider.
  if (input.pricing_rule_id) {
    const { data: rule } = await adminDb
      .from("pricing_rules")
      .select("id")
      .eq("id", input.pricing_rule_id)
      .eq("provider_id", providerId)
      .maybeSingle();
    if (!rule) return { error: "Invalid pricing rule" };
  }

  const notes = (input.notes ?? "").trim().slice(0, 200);

  const { error } = await adminDb.from("provider_schedule_exceptions").upsert(
    {
      provider_id: providerId,
      exception_date: input.date,
      type: input.type,
      open_at: openAt,
      close_at: closeAt,
      pricing_rule_id: input.pricing_rule_id ?? null,
      notes: notes || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "provider_id,exception_date" }
  );

  if (error) {
    console.error("upsertException failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  revalidatePath("/dashboard/availability");
  return { success: true };
}

export async function deleteException(exceptionDate: string) {
  const ctx = await getCallerProviderId();
  if ("error" in ctx) return ctx;
  const { providerId, adminDb } = ctx;

  if (!DATE_RE.test(exceptionDate)) return { error: "Invalid date" };

  const { error } = await adminDb
    .from("provider_schedule_exceptions")
    .delete()
    .eq("provider_id", providerId)
    .eq("exception_date", exceptionDate);
  if (error) {
    console.error("deleteException failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath("/dashboard/availability");
  return { success: true };
}
