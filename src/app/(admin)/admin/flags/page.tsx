import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import FlagsClient from "./flags-client";

export const metadata = { title: "Flagged Accounts" };

export default async function FlagsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const adminDb = createAdminClient();

  // Fetch providers with cancellation strikes or flagged bookings
  const { data: flaggedProviders } = await adminDb
    .from("providers")
    .select(
      `
      id, slug, status, cancellation_strikes, response_rate_percent,
      satisfaction_guarantee_active, admin_notes, created_at,
      users(full_name, email, avatar_url)
    `
    )
    .or("cancellation_strikes.gt.0,status.eq.suspended")
    .order("cancellation_strikes", { ascending: false });

  // Fetch bookings with misuse flags raised
  const { data: misuseFlaggedBookings } = await adminDb
    .from("bookings")
    .select(
      `
      id, starts_at, status, misuse_flag_raised, misuse_flag_notes,
      satisfaction_guarantee_used, agreed_price,
      providers(id, slug, users(full_name)),
      users(full_name)
    `
    )
    .eq("misuse_flag_raised", true)
    .order("created_at", { ascending: false });

  return (
    <FlagsClient
      flaggedProviders={(flaggedProviders ?? []) as unknown as Parameters<typeof FlagsClient>[0]["flaggedProviders"]}
      misuseFlaggedBookings={(misuseFlaggedBookings ?? []) as unknown as Parameters<typeof FlagsClient>[0]["misuseFlaggedBookings"]}
    />
  );
}
