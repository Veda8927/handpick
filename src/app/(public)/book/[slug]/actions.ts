"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { redirect } from "next/navigation";
import { sendBookingReceivedEmail } from "@/lib/email";
import { APP_CONFIG } from "@/config/app";
import { rateLimit, AUTH_LIMITS, formatRetryAfter } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import {
  addDaysToYMD,
  buildLocalDateTime,
  formatDateYMD,
  formatTimeLocal,
  generateTimeSlots,
  isDateBookable,
  PROVIDER_TIMEZONE,
  type ScheduleException,
  type WeeklyShift,
} from "@/lib/scheduling";

const MAX_ADDRESS_LEN = 300;
const MAX_NOTE_LEN = 1000;
const MAX_FUTURE_DAYS = 180;

export async function createBooking(formData: FormData) {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/book/${formData.get("provider_slug")}`);
  }

  // Rate limit: at most 5 booking attempts per 10 minutes per (user + ip).
  const ip = await getClientIp();
  const rl = await rateLimit(`booking|${user.id}|${ip}`, AUTH_LIMITS.booking);
  if (!rl.ok) {
    const retry = formatRetryAfter(rl.retryAfterMs ?? 0);
    return { error: `Too many booking attempts. Try again in ${retry}.` };
  }

  const providerId = (formData.get("provider_id") as string | null)?.trim() ?? "";
  const serviceId = (formData.get("service_id") as string | null)?.trim() ?? "";
  const startsAtRaw = (formData.get("starts_at") as string | null)?.trim() ?? "";
  const serviceType = formData.get("service_type") as "salon_visit" | "home_visit";
  const rawCustomerAddress = (formData.get("customer_address") as string | null)?.trim() ?? "";
  const rawCustomerNote = (formData.get("customer_note") as string | null)?.trim() ?? "";
  const customerAddress =
    rawCustomerAddress.length > 0 ? rawCustomerAddress.slice(0, MAX_ADDRESS_LEN) : null;
  const customerNote =
    rawCustomerNote.length > 0 ? rawCustomerNote.slice(0, MAX_NOTE_LEN) : null;
  const homeVisitSurcharge = Number(formData.get("home_visit_surcharge") || 0);
  const providerSlug = (formData.get("provider_slug") as string | null)?.trim() ?? "";
  const clientPricingRuleId =
    (formData.get("pricing_rule_id") as string | null)?.trim() || null;

  if (!providerId || !serviceId || !providerSlug) {
    return { error: "Missing booking details. Please start over." };
  }
  if (serviceType !== "salon_visit" && serviceType !== "home_visit") {
    return { error: "Please choose salon visit or home visit." };
  }
  if (!startsAtRaw) {
    return { error: "Please pick a time." };
  }

  // Parse the ISO timestamp sent by the client. It must be a real point in time.
  const startsAt = new Date(startsAtRaw);
  if (Number.isNaN(startsAt.getTime())) {
    return { error: "Invalid time." };
  }

  // Reject past or too-far-in-the-future bookings.
  const now = new Date();
  if (startsAt.getTime() <= now.getTime()) {
    return { error: "You can't book a time in the past." };
  }
  const horizon = new Date(now);
  horizon.setDate(horizon.getDate() + MAX_FUTURE_DAYS);
  if (startsAt.getTime() > horizon.getTime()) {
    return { error: `You can only book up to ${MAX_FUTURE_DAYS} days in advance.` };
  }
  if (!Number.isFinite(homeVisitSurcharge) || homeVisitSurcharge < 0) {
    return { error: "Invalid surcharge." };
  }

  // Load provider + service.
  const { data: provider } = await adminDb
    .from("providers")
    .select(
      "id, status, satisfaction_guarantee_active, home_visit_surcharge, home_visits_enabled"
    )
    .eq("id", providerId)
    .single();

  if (!provider || provider.status !== "approved") {
    return { error: "This provider is not currently accepting bookings." };
  }

  const { data: service } = await adminDb
    .from("provider_services")
    .select(
      "id, price, provider_id, duration_mins, buffer_after_mins, home_visit_available, is_active"
    )
    .eq("id", serviceId)
    .single();

  if (!service || service.provider_id !== providerId) {
    return { error: "Invalid service selection." };
  }
  if (!service.is_active) {
    return { error: "This service is not currently available." };
  }

  // Home-visit cross-field validation.
  if (serviceType === "home_visit") {
    if (!provider.home_visits_enabled) {
      return { error: "This provider does not offer home visits." };
    }
    if (!service.home_visit_available) {
      return { error: "This service is not available as a home visit." };
    }
    if (!customerAddress) {
      return { error: "Please enter an address for the home visit." };
    }
    const expectedSurcharge = Number(provider.home_visit_surcharge ?? 0);
    if (homeVisitSurcharge !== expectedSurcharge) {
      return { error: "The surcharge has changed. Please refresh and try again." };
    }
  } else if (homeVisitSurcharge !== 0) {
    return { error: "Invalid surcharge for salon visit." };
  }

  // Resolve the booking date (local) and re-run slot generation on the server
  // to make sure the chosen slot actually exists — client validation is not
  // trusted for pricing or time windows.
  const dateYmd = formatDateYMD(startsAt);
  const dayStart = buildLocalDateTime(dateYmd, "00:00");
  const dayEnd = buildLocalDateTime(addDaysToYMD(dateYmd, 1), "00:00");
  if (!dayStart || !dayEnd) {
    return { error: "Invalid booking date." };
  }

  const [{ data: weeklyHours }, { data: exceptions }, { data: pricingRules }, { data: liveBookings }] =
    await Promise.all([
      adminDb
        .from("provider_weekly_hours")
        .select("day_of_week, shift_index, open_at, close_at, pricing_rule_id")
        .eq("provider_id", providerId),
      adminDb
        .from("provider_schedule_exceptions")
        .select("exception_date, type, open_at, close_at, pricing_rule_id")
        .eq("provider_id", providerId)
        .eq("exception_date", dateYmd),
      adminDb
        .from("pricing_rules")
        .select("id, name, adjustment_percent")
        .eq("provider_id", providerId),
      adminDb
        .from("bookings")
        .select("starts_at, ends_at")
        .eq("provider_id", providerId)
        .in("status", ["pending", "confirmed"])
        .gte("starts_at", dayStart.toISOString())
        .lt("starts_at", dayEnd.toISOString()),
    ]);

  const rulesById = Object.fromEntries((pricingRules ?? []).map((r) => [r.id, r]));

  if (!isDateBookable({ date: dateYmd, weeklyHours: weeklyHours ?? [] as WeeklyShift[], exceptions: (exceptions ?? []) as ScheduleException[] })) {
    return { error: "That day isn't available." };
  }

  const validSlots = generateTimeSlots({
    date: dateYmd,
    serviceDurationMins: service.duration_mins,
    bufferAfterMins: service.buffer_after_mins ?? 0,
    basePrice: Number(service.price),
    weeklyHours: (weeklyHours ?? []) as WeeklyShift[],
    exceptions: (exceptions ?? []) as ScheduleException[],
    pricingRules: rulesById,
    existingBookings: liveBookings ?? [],
    now,
  });

  const matchingSlot = validSlots.find(
    (s) => new Date(s.startsAt).getTime() === startsAt.getTime()
  );
  if (!matchingSlot) {
    return { error: "That time isn't available. Pick another slot." };
  }

  // If the client told us which pricing rule applied, make sure it still
  // matches the server-computed slot — this prevents tampering.
  if ((clientPricingRuleId ?? null) !== (matchingSlot.pricingRuleId ?? null)) {
    return { error: "The price has changed. Please refresh and try again." };
  }

  const durationMins = service.duration_mins + (service.buffer_after_mins ?? 0);
  const endsAt = new Date(startsAt.getTime() + durationMins * 60_000);

  const basePrice = Number(service.price);
  const adjustedPrice = matchingSlot.adjustedPrice;

  // Satisfaction guarantee — first booking with this provider for this customer.
  const { count: existingBookingCount } = await adminDb
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", user.id)
    .eq("provider_id", providerId);

  const satisfactionGuaranteeUsed =
    provider.satisfaction_guarantee_active === true && (existingBookingCount ?? 0) === 0;

  const pendingExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const { data: booking, error } = await adminDb
    .from("bookings")
    .insert({
      customer_id: user.id,
      provider_id: providerId,
      service_id: serviceId,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      service_type: serviceType,
      customer_address: customerAddress,
      customer_note: customerNote,
      agreed_price: adjustedPrice,
      base_price: basePrice,
      adjusted_price: adjustedPrice,
      applied_pricing_rule_id: matchingSlot.pricingRuleId,
      home_visit_surcharge: homeVisitSurcharge,
      satisfaction_guarantee_used: satisfactionGuaranteeUsed,
      pending_expires_at: pendingExpiresAt,
    })
    .select("id")
    .single();

  if (error) {
    console.error("createBooking failed:", error);
    // Postgres code 23P01 = exclusion_violation from our overlap constraint.
    if (
      (error as { code?: string }).code === "23P01" ||
      error.message?.toLowerCase().includes("bookings_no_provider_overlap")
    ) {
      return { error: "That time was just booked by someone else. Please pick another slot." };
    }
    return { error: "Something went wrong. Please try again." };
  }

  // Fetch the display data for the email, then send. Failures are non-fatal.
  const { data: providerData } = await adminDb
    .from("providers")
    .select("users(full_name, email)")
    .eq("id", providerId)
    .single();

  const { data: serviceDetail } = await adminDb
    .from("provider_services")
    .select("custom_name, service_templates(name)")
    .eq("id", serviceId)
    .single();

  const providerUser = providerData?.users as unknown as {
    full_name: string;
    email: string;
  } | null;

  const serviceName =
    (serviceDetail?.service_templates as unknown as { name: string } | null)?.name ??
    serviceDetail?.custom_name ??
    "Service";

  const { data: customer } = await adminDb
    .from("users")
    .select("full_name")
    .eq("id", user.id)
    .single();

  if (providerUser) {
    try {
      const localDate = startsAt.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone: PROVIDER_TIMEZONE,
      });
      const result = await sendBookingReceivedEmail({
        providerEmail: providerUser.email,
        providerName: providerUser.full_name,
        customerName: customer?.full_name ?? "A customer",
        serviceName,
        bookingDate: `${localDate} at ${formatTimeLocal(startsAt)}`,
        locationType: serviceType,
        customerNote,
        dashboardUrl: `${APP_CONFIG.url}/dashboard/bookings`,
      });
      if (!result.success) {
        console.error("sendBookingReceivedEmail failed:", result.error);
      }
    } catch (emailErr) {
      console.error("sendBookingReceivedEmail threw:", emailErr);
    }

    const { data: providerRecord } = await adminDb
      .from("providers")
      .select("user_id")
      .eq("id", providerId)
      .single();

    if (providerRecord) {
      await adminDb.from("notifications").insert({
        user_id: providerRecord.user_id,
        trigger_event: "booking_received",
        reference_id: booking.id,
      });
    }
  }

  redirect(`/book/${providerSlug}/confirmation?booking=${booking.id}`);
}
