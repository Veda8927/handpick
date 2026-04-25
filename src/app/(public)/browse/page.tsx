import { createClient } from "@/utils/supabase/server";
import { APP_CONFIG } from "@/config/app";
import type { Metadata } from "next";
import BrowseClient from "./browse-client";
import TagFilterBar from "./tag-filter-bar";

export const metadata: Metadata = {
  title: `Browse Professionals | ${APP_CONFIG.name}`,
  description: `Find and book skilled professionals in Fort Collins on ${APP_CONFIG.name}. View portfolios, compare prices, and book with confidence.`,
};

interface SearchParams {
  q?: string;
  location?: string;
  lat?: string;
  lng?: string;
  badge?: string;
  price?: string;
  rating?: string;
  sort?: string;
  service_type?: string;
  tag?: string;
}

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  // Fetch the top ~12 active tags for the filter chip row.
  const { data: tagsForBar } = await supabase
    .from("service_tags")
    .select("id, slug, label, vertical, synonyms, sort_order, active")
    .eq("vertical", "hair")
    .eq("active", true)
    .order("sort_order")
    .limit(12);

  // If the user filtered by a tag, find the set of provider IDs whose
  // services are tagged with it. This is a separate query because we
  // want the main providers query to keep its existing joins/filters.
  let tagFilteredProviderIds: string[] | null = null;
  let activeTag: { id: string; slug: string; label: string } | null = null;
  if (params.tag) {
    const { data: tag } = await supabase
      .from("service_tags")
      .select("id, slug, label")
      .eq("slug", params.tag)
      .eq("active", true)
      .maybeSingle();
    if (tag) {
      activeTag = tag as { id: string; slug: string; label: string };
      const { data: assignments } = await supabase
        .from("service_tag_assignments")
        .select("provider_services(provider_id)")
        .eq("tag_id", tag.id);
      const ids = new Set<string>();
      for (const row of assignments ?? []) {
        const ps = (row as unknown as { provider_services: { provider_id: string } | { provider_id: string }[] | null })
          .provider_services;
        if (Array.isArray(ps)) {
          ps.forEach((p) => p?.provider_id && ids.add(p.provider_id));
        } else if (ps?.provider_id) {
          ids.add(ps.provider_id);
        }
      }
      tagFilteredProviderIds = Array.from(ids);
    }
  }

  let query = supabase
    .from("providers")
    .select(
      `
      id, slug, salon_address_full, salon_neighbourhood, salon_lat, salon_lng, avg_rating, review_count,
      home_visits_enabled, home_visit_surcharge, is_featured,
      satisfaction_guarantee_active,
      users(full_name, avatar_url),
      provider_specialties(specialty),
      portfolio_photos(id, storage_url, category, sort_order),
      provider_services(id, custom_name, price, duration_mins, is_active),
      badges(badge_type, status),
      provider_weekly_hours(day_of_week)
    `,
    )
    .eq("status", "approved");

  if (tagFilteredProviderIds !== null) {
    if (tagFilteredProviderIds.length === 0) {
      // No matches — short-circuit to an empty set by using an impossible filter.
      query = query.eq("id", "00000000-0000-0000-0000-000000000000");
    } else {
      query = query.in("id", tagFilteredProviderIds);
    }
  }

  if (params.badge === "satisfaction_guarantee") {
    query = query.eq("satisfaction_guarantee_active", true);
  }

  switch (params.sort) {
    case "rating":
      query = query.order("avg_rating", { ascending: false, nullsFirst: false });
      break;
    case "price":
      query = query.order("created_at", { ascending: true });
      break;
    case "newest":
      query = query.order("created_at", { ascending: false });
      break;
    default:
      query = query
        .order("is_featured", { ascending: false })
        .order("avg_rating", { ascending: false, nullsFirst: false });
  }

  const { data: providers, error: providerErr } = await query;
  if (providerErr) {
    console.error("Browse: failed to fetch providers", providerErr.message);
  }

  const { data: templates, error: templateErr } = await supabase
    .from("service_templates")
    .select("name")
    .order("sort_order");
  if (templateErr) {
    console.error("Browse: failed to fetch templates", templateErr.message);
  }

  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
        <TagFilterBar
          tags={(tagsForBar ?? []) as unknown as Parameters<typeof TagFilterBar>[0]["tags"]}
          activeSlug={activeTag?.slug ?? null}
          baseParams={params as Record<string, string | undefined>}
        />
        {activeTag && (
          <p className="mt-3 text-[13px] text-[#6B7280]">
            Showing professionals who offer{" "}
            <span className="font-semibold text-[#1a2332]">{activeTag.label}</span>.
          </p>
        )}
      </div>
      <BrowseClient
        providers={(providers ?? []) as unknown as Parameters<typeof BrowseClient>[0]["providers"]}
        searchSuggestions={(templates ?? []).map((t) => t.name)}
        initialFilters={params as Record<string, string | undefined>}
      />
    </div>
  );
}
