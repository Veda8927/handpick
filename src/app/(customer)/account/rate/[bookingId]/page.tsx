import { redirect, notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import RatingFormClient from "./rating-form-client";

interface PageProps {
  params: Promise<{ bookingId: string }>;
}

export default async function RatePage({ params }: PageProps) {
  const { bookingId } = await params;
  const supabase = await createClient();
  const adminDb = createAdminClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: booking } = await adminDb
    .from("bookings")
    .select(
      `
      id, starts_at, customer_id, status,
      providers(slug, users(full_name)),
      provider_services(custom_name, template_id, service_templates(name))
    `
    )
    .eq("id", bookingId)
    .eq("customer_id", user.id)
    .eq("status", "completed")
    .single();

  if (!booking) notFound();

  // Check if already rated
  const { data: existing } = await adminDb
    .from("ratings")
    .select("id")
    .eq("booking_id", bookingId)
    .single();

  if (existing) redirect("/account");

  const providerData = booking.providers as unknown as {
    slug: string;
    users: { full_name: string };
  } | null;
  const serviceData = booking.provider_services as unknown as {
    custom_name: string | null;
    service_templates: { name: string } | null;
  } | null;

  const providerName = providerData?.users?.full_name ?? "Your professional";
  const serviceName =
    serviceData?.service_templates?.name ?? serviceData?.custom_name ?? "Service";

  return (
    <RatingFormClient
      bookingId={bookingId}
      providerName={providerName}
      serviceName={serviceName}
      bookingDate={booking.starts_at}
    />
  );
}
