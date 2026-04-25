import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { sendBookingAutoCancelledEmail } from "@/lib/email";
import { APP_CONFIG } from "@/config/app";

/**
 * Auto-cancel pending bookings that have exceeded their 24-hour window.
 *
 * Call this route via a cron job (e.g. Vercel Cron, or manually):
 *   GET /api/cron/auto-cancel
 *
 * Protected by a simple secret check in production.
 */
export async function GET(request: Request) {
  // Verify cron secret via Authorization header. If CRON_SECRET is unset in
  // the environment, `!secret` is true and every request is rejected — fail
  // closed by default.
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminDb = createAdminClient();

  // Find all pending bookings past their expiry
  const { data: expiredBookings } = await adminDb
    .from("bookings")
    .select(
      `
      id, customer_id, provider_id, service_id,
      users(full_name, email),
      providers(users(full_name), cancellation_strikes)
    `
    )
    .eq("status", "pending")
    .lt("pending_expires_at", new Date().toISOString());

  if (!expiredBookings || expiredBookings.length === 0) {
    return NextResponse.json({ cancelled: 0 });
  }

  let cancelledCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (const booking of expiredBookings) {
    try {
      // Atomic guard: only flip to auto_cancelled if the booking is still
      // pending. If a provider accepted in the race between fetch and
      // update, this clause makes the UPDATE a no-op and we skip the row.
      const { data: updated, error: updateErr } = await adminDb
        .from("bookings")
        .update({ status: "auto_cancelled" })
        .eq("id", booking.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (updateErr) {
        console.error("auto-cancel update failed", booking.id, updateErr);
        errorCount++;
        continue;
      }
      if (!updated) {
        // Row was no longer pending — provider must have accepted or
        // cancelled in the meantime. Nothing to do.
        skippedCount++;
        continue;
      }

      // Increment provider's cancellation strikes
      const provider = booking.providers as unknown as {
        users: { full_name: string };
        cancellation_strikes: number;
      } | null;

      if (provider) {
        await adminDb
          .from("providers")
          .update({
            cancellation_strikes: (provider.cancellation_strikes ?? 0) + 1,
          })
          .eq("id", booking.provider_id);
      }

      // Send notification email to customer
      const customer = booking.users as unknown as {
        full_name: string;
        email: string;
      } | null;

      const { data: service } = await adminDb
        .from("provider_services")
        .select("custom_name, service_templates(name)")
        .eq("id", booking.service_id)
        .single();

      const serviceName =
        (service?.service_templates as unknown as { name: string } | null)?.name ??
        service?.custom_name ??
        "Service";

      if (customer) {
        try {
          const emailResult = await sendBookingAutoCancelledEmail({
            customerEmail: customer.email,
            customerName: customer.full_name,
            providerName: provider?.users?.full_name ?? "Your professional",
            serviceName,
            browseUrl: `${APP_CONFIG.url}/browse`,
          });
          if (!emailResult.success) {
            console.error(
              "auto-cancel email failed",
              booking.id,
              emailResult.error
            );
          }
        } catch (emailErr) {
          console.error("auto-cancel email threw", booking.id, emailErr);
        }

        await adminDb.from("notifications").insert({
          user_id: booking.customer_id,
          trigger_event: "booking_auto_cancelled",
          reference_id: booking.id,
        });
      }

      cancelledCount++;
    } catch (err) {
      // Per-iteration isolation: one bad row must not kill the batch.
      console.error("auto-cancel iteration failed", booking.id, err);
      errorCount++;
    }
  }

  return NextResponse.json({
    cancelled: cancelledCount,
    skipped: skippedCount,
    errors: errorCount,
  });
}
