"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sendReviewReceivedEmail } from "@/lib/email";
import { updateBadges } from "@/lib/badges";
import { APP_CONFIG } from "@/config/app";
import { rateLimit, AUTH_LIMITS, formatRetryAfter } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

const MAX_REVIEW_LEN = 1000;

export async function submitRating(formData: FormData) {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const ip = await getClientIp();
  const rl = await rateLimit(`rating|${user.id}|${ip}`, AUTH_LIMITS.rating);
  if (!rl.ok) {
    const retry = formatRetryAfter(rl.retryAfterMs ?? 0);
    return { error: `Too many ratings. Try again in ${retry}.` };
  }

  const bookingId = ((formData.get("booking_id") as string | null) ?? "").trim();
  const stars = Number(formData.get("stars"));
  const rawReview = ((formData.get("review_text") as string | null) ?? "").trim();

  if (!bookingId) return { error: "Missing booking id." };
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { error: "Pick a star rating between 1 and 5." };
  }
  if (rawReview.length > MAX_REVIEW_LEN) {
    return { error: `Review must be ${MAX_REVIEW_LEN} characters or fewer.` };
  }
  const reviewText = rawReview.length > 0 ? rawReview : null;

  // Verify the booking belongs to this customer and is completed
  const { data: booking } = await adminDb
    .from("bookings")
    .select("id, customer_id, provider_id, service_id, starts_at")
    .eq("id", bookingId)
    .eq("customer_id", user.id)
    .eq("status", "completed")
    .single();

  if (!booking) return { error: "Booking not found or not eligible for rating." };

  // Check 7-day window from the appointment start time. Compare against the
  // end-of-day on day 7 so ratings submitted late on day 7 still count.
  const deadline = new Date(booking.starts_at);
  deadline.setDate(deadline.getDate() + 7);
  deadline.setHours(23, 59, 59, 999);
  if (new Date() > deadline) return { error: "Rating window has expired (7 days)." };

  // Check if already rated
  const { data: existing } = await adminDb
    .from("ratings")
    .select("id")
    .eq("booking_id", bookingId)
    .single();

  if (existing) return { error: "You have already rated this booking." };

  // Insert rating
  const { error } = await adminDb.from("ratings").insert({
    booking_id: bookingId,
    customer_id: user.id,
    provider_id: booking.provider_id,
    stars,
    review_text: reviewText,
    expires_at: deadline.toISOString(),
  });

  if (error) {
    console.error("submitRating failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  // Update provider avg_rating and review_count
  const { data: allRatings } = await adminDb
    .from("ratings")
    .select("stars")
    .eq("provider_id", booking.provider_id)
    .eq("is_visible", true);

  if (allRatings && allRatings.length > 0) {
    const avg =
      allRatings.reduce((sum, r) => sum + r.stars, 0) / allRatings.length;

    await adminDb
      .from("providers")
      .update({
        avg_rating: Math.round(avg * 10) / 10,
        review_count: allRatings.length,
      })
      .eq("id", booking.provider_id);
  }

  // Update badge status (auto-expire New & Verified at 10 reviews)
  await updateBadges(booking.provider_id);

  // Send review notification to provider
  const { data: provider } = await adminDb
    .from("providers")
    .select("user_id, users(full_name, email)")
    .eq("id", booking.provider_id)
    .single();

  const providerUser = provider?.users as unknown as {
    full_name: string;
    email: string;
  } | null;

  if (providerUser && provider) {
    try {
      const result = await sendReviewReceivedEmail({
        providerEmail: providerUser.email,
        providerName: providerUser.full_name,
        customerFirstName:
          user.user_metadata?.full_name?.split(" ")[0] ?? "A customer",
        stars,
        reviewText,
        dashboardUrl: `${APP_CONFIG.url}/dashboard/bookings`,
      });
      if (!result.success) {
        console.error("sendReviewReceivedEmail failed:", result.error);
      }
    } catch (emailErr) {
      console.error("sendReviewReceivedEmail threw:", emailErr);
    }

    await adminDb.from("notifications").insert({
      user_id: provider.user_id,
      trigger_event: "review_received",
      reference_id: bookingId,
    });
  }

  revalidatePath("/account");
  redirect("/account");
}
