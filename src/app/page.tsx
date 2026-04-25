import { createClient } from "@/utils/supabase/server";
import HomeClient from "./home-client";

export default async function HomePage() {
  const supabase = await createClient();

  // Fetch featured providers (admin-selected or top rated, approved)
  const { data: featured } = await supabase
    .from("providers")
    .select(
      `
      id, slug, avg_rating, review_count, satisfaction_guarantee_active,
      users(full_name, avatar_url),
      provider_specialties(specialty),
      portfolio_photos(storage_url, sort_order),
      badges(badge_type, status)
    `
    )
    .eq("status", "approved")
    .order("is_featured", { ascending: false })
    .order("avg_rating", { ascending: false, nullsFirst: false })
    .limit(6);

  // Fetch New & Verified providers
  const { data: newVerified } = await supabase
    .from("providers")
    .select(
      `
      id, slug,
      users(full_name, avatar_url),
      provider_specialties(specialty),
      portfolio_photos(storage_url, sort_order),
      badges!inner(badge_type, status)
    `
    )
    .eq("status", "approved")
    .eq("badges.badge_type", "new_verified")
    .eq("badges.status", "active")
    .limit(4);

  return (
    <HomeClient
      featured={(featured ?? []) as unknown as Parameters<typeof HomeClient>[0]["featured"]}
      newVerified={(newVerified ?? []) as unknown as Parameters<typeof HomeClient>[0]["newVerified"]}
    />
  );
}
