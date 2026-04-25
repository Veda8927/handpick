"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

const CUSTOMER_CANCEL_CUTOFF_MS = 24 * 60 * 60 * 1000;

export async function cancelBooking(formData: FormData) {
  const bookingId = formData.get("booking_id") as string;
  if (!bookingId) redirect("/account?error=Missing booking ID");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");

  const ip = await getClientIp();
  const rl = await rateLimit(`booking_cancel|${user.id}|${ip}`, AUTH_LIMITS.bookingCancel);
  if (!rl.ok) {
    const retry = formatRetryAfter(rl.retryAfterMs ?? 0);
    redirect(`/account?error=${encodeURIComponent(`Too many cancellation attempts. Try again in ${retry}.`)}`);
  }

  const adminDb = createAdminClient();

  // Verify the booking belongs to this customer and is cancellable
  const { data: booking } = await adminDb
    .from("bookings")
    .select("id, status, customer_id, starts_at")
    .eq("id", bookingId)
    .single();

  if (!booking || booking.customer_id !== user.id) {
    redirect("/account?error=Booking not found");
  }

  if (!["pending", "confirmed"].includes(booking.status)) {
    redirect("/account?error=This booking cannot be cancelled");
  }
  if (
    booking.status === "confirmed" &&
    new Date(booking.starts_at).getTime() - Date.now() < CUSTOMER_CANCEL_CUTOFF_MS
  ) {
    redirect("/account?error=Confirmed bookings can only be cancelled at least 24 hours before the appointment");
  }

  const { error } = await adminDb
    .from("bookings")
    .update({ status: "cancelled_by_customer" })
    .eq("id", bookingId)
    .eq("customer_id", user.id)
    .in("status", ["pending", "confirmed"]);

  if (error) {
    redirect("/account?error=Failed to cancel booking. Please try again.");
  }

  revalidatePath("/account");
  redirect("/account");
}
