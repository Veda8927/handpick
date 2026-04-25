import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { APP_CONFIG } from "@/config/app";
import Link from "next/link";
import { CalendarDays, ArrowRight, Settings } from "lucide-react";
import Navbar from "@/components/shared/navbar";
import BookingCard, { type BookingRecord } from "./booking-card";
import type { Metadata } from "next";

export const metadata: Metadata = { title: `My Bookings | ${APP_CONFIG.name}` };

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");

  const adminDb = createAdminClient();

  const { data: profile } = await adminDb
    .from("users")
    .select("full_name, email, phone, role")
    .eq("id", user.id)
    .single();

  const { data: bookings } = await adminDb
    .from("bookings")
    .select(`
      id, starts_at, ends_at, service_type, agreed_price, home_visit_surcharge,
      status, pending_expires_at, customer_note, satisfaction_guarantee_used, customer_address,
      providers(slug, salon_neighbourhood, users(full_name, phone, email)),
      provider_services(id, custom_name, duration_mins, template_id, service_templates(name))
    `)
    .eq("customer_id", user.id)
    .order("starts_at", { ascending: false });

  const bookingIds = (bookings ?? []).map((b) => b.id);
  const { data: ratings } = bookingIds.length > 0
    ? await adminDb.from("ratings").select("booking_id").in("booking_id", bookingIds)
    : { data: [] };
  const ratedBookingIds = new Set((ratings ?? []).map((r) => r.booking_id));

  const firstName = profile?.full_name?.split(" ")[0] ?? "there";
  const upcomingBookings = (bookings ?? []).filter((b) => ["pending", "confirmed"].includes(b.status));
  const pastBookings = (bookings ?? []).filter((b) => !["pending", "confirmed"].includes(b.status));

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10 md:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">Hey, {firstName}</h1>
            <p className="mt-1 text-[14px] text-[#6B7280]">Manage your bookings and account</p>
          </div>
          <Link
            href="/account/settings"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#1a2332]/30 transition-colors hover:bg-gray-100 hover:text-[#1a2332]/60"
            aria-label="Account settings"
          >
            <Settings className="h-[18px] w-[18px]" />
          </Link>
        </div>

        {/* Empty */}
        {(!bookings || bookings.length === 0) && (
          <div className="mt-10 rounded-2xl bg-white p-10 text-center shadow-sm sm:p-14">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAFAFA]">
              <CalendarDays className="h-6 w-6 text-[#1a2332]/20" />
            </div>
            <h3 className="text-[16px] font-semibold text-[#1a2332]">No bookings yet</h3>
            <p className="mx-auto mt-1.5 max-w-xs text-[13px] text-[#6B7280]">Find a professional and book your first appointment</p>
            <Link href="/browse" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#1a2332] px-6 text-[13px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]">
              Find a professional <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Upcoming */}
        {upcomingBookings.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">Upcoming</h2>
            <div className="space-y-4">
              {upcomingBookings.map((booking) => (
                <BookingCard key={booking.id} booking={booking as unknown as BookingRecord} isRated={ratedBookingIds.has(booking.id)} />
              ))}
            </div>
          </section>
        )}

        {/* Past */}
        {pastBookings.length > 0 && (
          <section className={upcomingBookings.length > 0 ? "mt-10" : "mt-8"}>
            <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">Past</h2>
            <div className="space-y-3">
              {pastBookings.map((booking) => (
                <BookingCard key={booking.id} booking={booking as unknown as BookingRecord} isRated={ratedBookingIds.has(booking.id)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
