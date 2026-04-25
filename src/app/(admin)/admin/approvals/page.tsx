import { createAdminClient } from "@/utils/supabase/admin";
import ApprovalsClient from "./approvals-client";

export default async function ApprovalsPage() {
  const supabase = createAdminClient();

  const { data: providers } = await supabase
    .from("providers")
    .select(
      `
      id, slug, status, admin_notes, profile_submitted_at,
      salon_address_full, salon_neighbourhood, created_at,
      users(full_name, email, phone, avatar_url),
      portfolio_photos(id, storage_url, category, sort_order),
      provider_services(custom_name, price, duration_mins, is_active, template_id, service_templates(name)),
      provider_weekly_hours(day_of_week, open_at, close_at)
    `
    )
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  return <ApprovalsClient providers={(providers ?? []) as unknown as Parameters<typeof ApprovalsClient>[0]["providers"]} />;
}
