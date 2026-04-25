"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import {
  sendBookingConfirmedEmail,
} from "@/lib/email";
import { APP_CONFIG } from "@/config/app";
import { PROVIDER_TIMEZONE, formatTimeLocal } from "@/lib/scheduling";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

type ProviderBookingActionResult =
  | { success: true; error?: undefined }
  | { success?: false; error: string };

async function checkProviderBookingRateLimit(
  userId: string,
  action: string
): Promise<ProviderBookingActionResult | null> {
  const ip = await getClientIp();
  const rl = await rateLimit(
    `provider_booking|${action}|${userId}|${ip}`,
    AUTH_LIMITS.providerBookingAction
  );
  if (!rl.ok) {
    return {
      error: `Too many booking updates. Try again in ${formatRetryAfter(rl.retryAfterMs ?? 0)}.`,
    };
  }
  return null;
}

export async function acceptBooking(
  bookingId: string
): Promise<ProviderBookingActionResult> {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const rateLimited = await checkProviderBookingRateLimit(user.id, "accept");
  if (rateLimited) return rateLimited;

  // Verify booking belongs to this provider
  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  // Update booking status
  const { data: updatedBooking, error } = await adminDb
    .from("bookings")
    .update({ status: "confirmed" })
    .eq("id", bookingId)
    .eq("provider_id", provider.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("acceptBooking failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  if (!updatedBooking) {
    return { error: "Only pending bookings can be accepted." };
  }

  // Fetch booking details for email
  const { data: booking } = await adminDb
    .from("bookings")
    .select("starts_at, ends_at, service_type, customer_id, provider_id, service_id")
    .eq("id", bookingId)
    .single();

  if (booking) {
    const { data: customer } = await adminDb
      .from("users")
      .select("email, full_name")
      .eq("id", booking.customer_id)
      .single();

    const { data: provider } = await adminDb
      .from("providers")
      .select("salon_neighbourhood, salon_address_full, users(full_name, phone, email)")
      .eq("id", booking.provider_id)
      .single();

    const { data: service } = await adminDb
      .from("provider_services")
      .select("custom_name, template_id, service_templates(name)")
      .eq("id", booking.service_id)
      .single();

    const providerUser = provider?.users as unknown as { full_name: string; phone: string | null; email: string | null } | null;
    const serviceName =
      (service?.service_templates as unknown as { name: string } | null)?.name ??
      service?.custom_name ??
      "Service";

    if (customer && providerUser) {
      const location =
        booking.service_type === "salon_visit"
          ? provider?.salon_address_full ?? provider?.salon_neighbourhood ?? "Salon"
          : "Home visit";

      try {
        const startsAt = new Date(booking.starts_at);
        const localDate = startsAt.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          timeZone: PROVIDER_TIMEZONE,
        });
        const localTime = formatTimeLocal(startsAt);
        const emailResult = await sendBookingConfirmedEmail({
          customerEmail: customer.email,
          customerName: customer.full_name,
          providerName: providerUser.full_name,
          serviceName,
          bookingDate: `${localDate} at ${localTime}`,
          location,
          providerPhone: providerUser.phone,
          providerEmail: providerUser.email ?? "",
        });
        if (!emailResult.success) {
          console.error("sendBookingConfirmedEmail failed:", emailResult.error);
        }
      } catch (emailErr) {
        console.error("sendBookingConfirmedEmail threw:", emailErr);
      }

      // Log notification
      await adminDb.from("notifications").insert({
        user_id: booking.customer_id,
        trigger_event: "booking_confirmed",
        reference_id: bookingId,
      });
    }
  }

  revalidatePath("/dashboard/bookings");
  return { success: true };
}

export async function declineBooking(
  bookingId: string
): Promise<ProviderBookingActionResult> {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const rateLimited = await checkProviderBookingRateLimit(user.id, "decline");
  if (rateLimited) return rateLimited;

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  const { data: updatedBooking, error } = await adminDb
    .from("bookings")
    .update({ status: "cancelled_by_provider" })
    .eq("id", bookingId)
    .eq("provider_id", provider.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("declineBooking failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  if (!updatedBooking) {
    return { error: "Only pending bookings can be declined." };
  }

  revalidatePath("/dashboard/bookings");
  return { success: true };
}

export async function markBookingComplete(
  bookingId: string
): Promise<ProviderBookingActionResult> {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const rateLimited = await checkProviderBookingRateLimit(user.id, "complete");
  if (rateLimited) return rateLimited;

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  const { data: updatedBooking, error } = await adminDb
    .from("bookings")
    .update({ status: "completed" })
    .eq("id", bookingId)
    .eq("provider_id", provider.id)
    .eq("status", "confirmed")
    .lte("starts_at", new Date().toISOString())
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("markBookingComplete failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  if (!updatedBooking) {
    return { error: "Only confirmed past bookings can be marked complete." };
  }

  // Send rating reminder email to customer
  const { data: booking } = await adminDb
    .from("bookings")
    .select("customer_id, provider_id, service_id")
    .eq("id", bookingId)
    .single();

  if (booking) {
    const { data: customer } = await adminDb
      .from("users")
      .select("email, full_name")
      .eq("id", booking.customer_id)
      .single();

    const { data: provider } = await adminDb
      .from("providers")
      .select("users(full_name)")
      .eq("id", booking.provider_id)
      .single();

    const { data: service } = await adminDb
      .from("provider_services")
      .select("custom_name, service_templates(name)")
      .eq("id", booking.service_id)
      .single();

    const providerUser = provider?.users as unknown as { full_name: string } | null;
    const serviceName =
      (service?.service_templates as unknown as { name: string } | null)?.name ??
      service?.custom_name ??
      "Service";

    if (customer && providerUser) {
      try {
        const { sendRatingReminderEmail } = await import("@/lib/email");
        const emailResult = await sendRatingReminderEmail({
          customerEmail: customer.email,
          customerName: customer.full_name,
          providerName: providerUser.full_name,
          serviceName,
          rateUrl: `${APP_CONFIG.url}/account/rate/${bookingId}`,
        });
        if (!emailResult.success) {
          console.error("sendRatingReminderEmail failed:", emailResult.error);
        }
      } catch (emailErr) {
        console.error("sendRatingReminderEmail threw:", emailErr);
      }

      await adminDb.from("notifications").insert({
        user_id: booking.customer_id,
        trigger_event: "rating_reminder",
        reference_id: bookingId,
      });
    }
  }

  revalidatePath("/dashboard/bookings");
  return { success: true };
}

export async function reportMisuse(
  bookingId: string
): Promise<ProviderBookingActionResult> {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const rateLimited = await checkProviderBookingRateLimit(user.id, "misuse");
  if (rateLimited) return rateLimited;

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  const { data: updatedBooking, error } = await adminDb
    .from("bookings")
    .update({ misuse_flag_raised: true })
    .eq("id", bookingId)
    .eq("provider_id", provider.id)
    .eq("status", "completed")
    .eq("misuse_flag_raised", false)
    .eq("satisfaction_guarantee_used", true)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("reportMisuse failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  if (!updatedBooking) {
    return { error: "Only completed Satisfaction Guarantee bookings can be flagged once." };
  }

  revalidatePath("/dashboard/bookings");
  return { success: true };
}
