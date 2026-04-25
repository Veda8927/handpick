import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { APP_CONFIG } from "@/config/app";
import type { Metadata } from "next";
import BookingFlowClient from "./booking-flow-client";
import { addDaysToYMD, buildLocalDateTime, formatDateYMD } from "@/lib/scheduling";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: provider } = await supabase
    .from("providers")
    .select("users(full_name)")
    .eq("slug", slug)
    .single();
  const name = (provider?.users as unknown as { full_name: string } | null)?.full_name;
  return {
    title: name ? `Book with ${name}` : "Book an appointment",
    description: `Book an appointment with a professional on ${APP_CONFIG.name}.`,
  };
}

export default async function BookingPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { service: preselectedServiceId } = await searchParams;
  const supabase = await createClient();
  const adminDb = createAdminClient();

  const { data: provider } = await adminDb
    .from("providers")
    .select(
      `
      id, slug, salon_neighbourhood, home_visits_enabled,
      home_visit_radius_miles, home_visit_surcharge,
      satisfaction_guarantee_active,
      users(full_name, avatar_url, phone, email),
      provider_services(id, custom_name, description, price, duration_mins, buffer_after_mins, home_visit_available, is_active, sort_order, template_id, service_templates(name))
    `
    )
    .eq("slug", slug)
    .eq("status", "approved")
    .single();

  if (!provider) notFound();

  // Fetch the provider's scheduling data — weekly hours, exceptions, rules,
  // and the next 180 days of live bookings so the slot picker knows what's
  // already taken. Everything runs in parallel.
  const todayYmd = formatDateYMD(new Date());
  const horizonYmd = addDaysToYMD(todayYmd, 180);
  const todayStart = buildLocalDateTime(todayYmd, "00:00") ?? new Date();
  const horizonEnd = buildLocalDateTime(addDaysToYMD(todayYmd, 181), "00:00") ?? new Date(Date.now() + 181 * 24 * 60 * 60 * 1000);

  const [
    { data: weeklyHours },
    { data: pricingRules },
    { data: exceptions },
    { data: liveBookings },
  ] = await Promise.all([
    adminDb
      .from("provider_weekly_hours")
      .select("day_of_week, shift_index, open_at, close_at, pricing_rule_id")
      .eq("provider_id", provider.id),
    adminDb
      .from("pricing_rules")
      .select("id, name, adjustment_percent")
      .eq("provider_id", provider.id),
    adminDb
      .from("provider_schedule_exceptions")
      .select("exception_date, type, open_at, close_at, pricing_rule_id")
      .eq("provider_id", provider.id)
      .gte("exception_date", todayYmd)
      .lte("exception_date", horizonYmd),
    adminDb
      .from("bookings")
      .select("starts_at, ends_at")
      .eq("provider_id", provider.id)
      .in("status", ["pending", "confirmed"])
      .gte("starts_at", todayStart.toISOString())
      .lt("starts_at", horizonEnd.toISOString()),
  ]);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <BookingFlowClient
      provider={provider as unknown as Parameters<typeof BookingFlowClient>[0]["provider"]}
      preselectedServiceId={preselectedServiceId ?? null}
      isLoggedIn={!!user}
      weeklyHours={weeklyHours ?? []}
      pricingRules={pricingRules ?? []}
      exceptions={exceptions ?? []}
      liveBookings={liveBookings ?? []}
    />
  );
}
