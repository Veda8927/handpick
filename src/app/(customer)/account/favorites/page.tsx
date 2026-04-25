import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { APP_CONFIG } from "@/config/app";
import type { Metadata } from "next";
import FavoritesClient from "./favorites-client";

export const metadata: Metadata = {
  title: `Saved Stylists | ${APP_CONFIG.name}`,
};
export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account/favorites");

  const adminDb = createAdminClient();

  const { data: favorites } = await adminDb
    .from("favorites")
    .select(
      `
      id, provider_id,
      providers(
        id, slug, status, avg_rating, review_count, salon_neighbourhood,
        users(full_name, avatar_url),
        provider_specialties(specialty),
        provider_services(custom_name, price, is_active),
        portfolio_photos(storage_url, sort_order)
      )
    `
    )
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false });

  // Hide saved rows whose provider is no longer approved so customers don't
  // see stylists that got suspended or rejected.
  const savedProviders = (favorites ?? []).filter((f) => {
    const p = (f as unknown as { providers?: { status?: string } }).providers;
    return p?.status === "approved";
  });

  return (
    <FavoritesClient
      savedProviders={
        savedProviders as unknown as Parameters<typeof FavoritesClient>[0]["savedProviders"]
      }
      userId={user.id}
    />
  );
}
