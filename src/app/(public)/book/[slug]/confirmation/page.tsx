import { createClient } from "@/utils/supabase/server";
import { notFound, redirect } from "next/navigation";
import ConfirmationContent from "./confirmation-content";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ booking?: string }>;
}

export default async function BookingConfirmationPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const { booking: bookingId } = await searchParams;
  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();

  const returnTo = `/book/${slug}/confirmation${bookingId ? `?booking=${bookingId}` : ""}`;
  if (!authUser) {
    const next = encodeURIComponent(returnTo);
    const msg = encodeURIComponent(
      "Your session expired. Sign in again to view your booking confirmation."
    );
    redirect(`/login?next=${next}&message=${msg}`);
  }

  if (!bookingId) notFound();

  const { data: booking } = await supabase
    .from("bookings")
    .select(
      "id, starts_at, ends_at, base_price, adjusted_price, service_type, agreed_price, home_visit_surcharge, customer_note, customer_id"
    )
    .eq("id", bookingId)
    .single();

  if (!booking) notFound();
  if (booking.customer_id !== authUser.id) notFound();

  const { data: provider } = await supabase
    .from("providers")
    .select("salon_neighbourhood, users(full_name, phone, email)")
    .eq("slug", slug)
    .single();

  const providerUser = provider?.users as unknown as {
    full_name: string;
    phone: string | null;
    email: string | null;
  } | null;

  return (
    <ConfirmationContent
      booking={booking}
      provider={provider}
      providerUser={providerUser}
    />
  );
}
