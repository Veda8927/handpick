import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import BookingsInboxClient from "./bookings-inbox-client";
import { getProviderHomePath } from "@/lib/provider-flow";

export default async function BookingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const adminDb = createAdminClient();

  const { data: provider } = await adminDb
    .from("providers")
    .select("id, status")
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");
  if (provider.status !== "approved") redirect(getProviderHomePath(provider.status));

  // Bound the result set. We always load every pending + confirmed
  // booking (active work must be visible), and cap history at the most
  // recent 50 so a provider with thousands of completed bookings doesn't
  // blow up the page. Load-more for older history is a future enhancement.
  const SELECT = `
    id, starts_at, ends_at, base_price, adjusted_price, service_type, agreed_price, home_visit_surcharge,
    status, customer_note, pending_expires_at, customer_address,
    satisfaction_guarantee_used, misuse_flag_raised,
    users(full_name, phone, email),
    provider_services(custom_name, duration_mins, template_id, service_templates(name))
  `;

  const [{ data: activeBookings }, { data: historyBookings }] =
    await Promise.all([
      adminDb
        .from("bookings")
        .select(SELECT)
        .eq("provider_id", provider.id)
        .in("status", ["pending", "confirmed"])
        .order("created_at", { ascending: false }),
      adminDb
        .from("bookings")
        .select(SELECT)
        .eq("provider_id", provider.id)
        .not("status", "in", "(pending,confirmed)")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const bookings = [...(activeBookings ?? []), ...(historyBookings ?? [])];

  return (
    <BookingsInboxClient
      bookings={bookings as unknown as Parameters<typeof BookingsInboxClient>[0]["bookings"]}
    />
  );
}
