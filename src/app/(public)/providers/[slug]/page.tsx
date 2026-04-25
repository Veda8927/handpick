import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { APP_CONFIG } from "@/config/app";
import type { Metadata } from "next";
import ProviderProfileClient from "./provider-profile-client";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: provider } = await supabase
    .from("providers")
    .select("slug, users(full_name)")
    .eq("slug", slug)
    .eq("status", "approved")
    .single();

  if (!provider) return { title: "Provider Not Found" };

  const users = provider.users as unknown as { full_name: string } | { full_name: string }[] | null;
  const name = Array.isArray(users) ? users[0]?.full_name : users?.full_name ?? "Provider";

  const title = `${name} | ${APP_CONFIG.name}`;
  const description = `Book ${name} on ${APP_CONFIG.name}. View their portfolio, services, and reviews.`;

  return {
    title,
    description,
    openGraph: {
      type: "profile",
      title,
      description,
      siteName: APP_CONFIG.name,
      url: `${APP_CONFIG.url}/providers/${slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ProviderProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const supabase = await createClient();
  const adminDb = createAdminClient();

  // Fetch provider + ratings in parallel. The ratings query joins the
  // customer name in a single round trip (no more separate customer
  // lookup) and filters via the `providers` inner join on the slug, so
  // it doesn't need to wait for the provider query to resolve first.
  const [providerResult, ratingsResult] = await Promise.all([
    supabase
      .from("providers")
      .select(
        `
        *,
        users(id, full_name, email, avatar_url),
        provider_specialties(id, specialty),
        portfolio_photos(id, storage_url, category, is_before_after, pair_id, sort_order),
        provider_services(id, template_id, custom_name, description, price, duration_mins, home_visit_available, is_active, sort_order, group_id),
        badges(id, badge_type, status)
      `
      )
      .eq("slug", slug)
      .eq("status", "approved")
      .single(),
    supabase
      .from("ratings")
      .select(
        `
        id, stars, review_text, provider_response, created_at,
        users(full_name),
        providers!inner(slug)
      `
      )
      .eq("providers.slug", slug)
      .eq("is_visible", true)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const provider = providerResult.data;
  if (!provider) {
    notFound();
  }

  const { data: serviceGroups } = await adminDb
    .from("service_groups")
    .select("id, provider_id, name, sort_order")
    .eq("provider_id", provider.id)
    .order("sort_order");

  const ratings = (ratingsResult.data ?? []).map((r) => {
    const u = r.users as unknown as { full_name: string } | null;
    return {
      id: r.id as string,
      stars: r.stars as number,
      review_text: r.review_text as string | null,
      provider_response: r.provider_response as string | null,
      users: { full_name: u?.full_name ?? "Anonymous" },
    };
  });

  // Increment profile views (fire-and-forget — don't block the response)
  void adminDb
    .from("providers")
    .update({ profile_views: (provider.profile_views as number) + 1 })
    .eq("id", provider.id);

  return (
    <ProviderProfileClient
      provider={provider as unknown as Parameters<typeof ProviderProfileClient>[0]["provider"]}
      ratings={ratings}
      serviceGroups={(serviceGroups ?? []) as unknown as Parameters<typeof ProviderProfileClient>[0]["serviceGroups"]}
    />
  );
}
