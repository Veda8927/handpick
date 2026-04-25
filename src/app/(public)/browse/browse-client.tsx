"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Search, Star, MapPin, Shield, Sparkles, Clock, ArrowRight, SearchX, ChevronDown, X, Check } from "lucide-react";
import { SPECIALTY_LABELS } from "@/config/specialties";
import { calculateDistanceMiles } from "@/lib/location";
import Navbar from "@/components/shared/navbar";
import Footer from "@/components/shared/footer";

const BADGE_FILTERS = [
  { value: "all", label: "All pros" },
  { value: "satisfaction_guarantee", label: "Risk-Free" },
  { value: "new_verified", label: "New" },
] as const;

const PRICE_FILTERS = [
  { value: "any", label: "Any price" },
  { value: "30", label: "Under $30" },
  { value: "60", label: "Under $60" },
  { value: "100", label: "Under $100" },
] as const;

const AVAILABILITY_FILTERS = [
  { value: "all", label: "All" },
  { value: "today", label: "Available Today" },
  { value: "this_week", label: "Available This Week" },
] as const;

const SORT_OPTIONS = [
  { value: "best", label: "Recommended" },
  { value: "rating", label: "Top rated" },
  { value: "price", label: "Lowest price" },
  { value: "newest", label: "Newest" },
] as const;

interface ProviderCard {
  id: string;
  slug: string;
  salon_address_full: string | null;
  salon_neighbourhood: string | null;
  salon_lat: number | null;
  salon_lng: number | null;
  avg_rating: number | null;
  review_count: number;
  home_visits_enabled: boolean;
  home_visit_surcharge: number | null;
  is_featured: boolean;
  satisfaction_guarantee_active: boolean;
  users: { full_name: string; avatar_url: string | null };
  provider_specialties: { specialty: string }[];
  portfolio_photos: { id: string; storage_url: string; sort_order: number }[];
  provider_services: {
    id: string;
    custom_name: string | null;
    price: number;
    is_active: boolean;
  }[];
  badges: { badge_type: string; status: string }[];
  provider_weekly_hours: { day_of_week: number }[];
}

interface BrowseClientProps {
  providers: ProviderCard[];
  searchSuggestions: string[];
  initialFilters: Record<string, string | undefined>;
}

export default function BrowseClient({ providers, initialFilters }: BrowseClientProps) {
  const locationQuery = (initialFilters.location ?? "").trim();
  const parsedLat = initialFilters.lat ? Number(initialFilters.lat) : null;
  const parsedLng = initialFilters.lng ? Number(initialFilters.lng) : null;
  const hasSearchCoordinates = parsedLat != null && parsedLng != null && Number.isFinite(parsedLat) && Number.isFinite(parsedLng);

  const [searchQuery, setSearchQuery] = useState(initialFilters.q ?? "");
  const [badgeFilter, setBadgeFilter] = useState(initialFilters.badge ?? "all");
  const [priceFilter, setPriceFilter] = useState(initialFilters.price ?? "any");
  const [ratingFilter, setRatingFilter] = useState(initialFilters.rating ?? "any");
  const [sortBy, setSortBy] = useState(initialFilters.sort ?? "best");
  const [serviceTypeFilter, setServiceTypeFilter] = useState(initialFilters.service_type ?? "any");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");

  const hasActiveFilters = badgeFilter !== "all" || priceFilter !== "any" || ratingFilter !== "any" || serviceTypeFilter !== "any" || availabilityFilter !== "all" || searchQuery.trim() !== "";

  function resetFilters() {
    setSearchQuery("");
    setBadgeFilter("all");
    setPriceFilter("any");
    setRatingFilter("any");
    setServiceTypeFilter("any");
    setAvailabilityFilter("all");
    setSortBy("best");
  }

  function getSearchDistance(p: ProviderCard): number | null {
    if (!hasSearchCoordinates || p.salon_lat == null || p.salon_lng == null || parsedLat == null || parsedLng == null) return null;
    return calculateDistanceMiles(parsedLat, parsedLng, Number(p.salon_lat), Number(p.salon_lng));
  }

  const filtered = useMemo(() => {
    let result = [...providers];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((p) => {
        const name = p.users?.full_name?.toLowerCase() ?? "";
        const specialties = (p.provider_specialties ?? []).map((s) => SPECIALTY_LABELS[s.specialty]?.toLowerCase() ?? "").join(" ");
        const services = (p.provider_services ?? []).filter((s) => s.is_active).map((s) => s.custom_name?.toLowerCase() ?? "").join(" ");
        return name.includes(q) || specialties.includes(q) || services.includes(q);
      });
    }

    if (locationQuery && !hasSearchCoordinates) {
      const q = locationQuery.toLowerCase();
      const qTokens = q.split(/[^a-z0-9]+/).filter((token) => token.length > 2);
      result = result.filter((p) => {
        const locationText = [p.salon_address_full, p.salon_neighbourhood].filter(Boolean).join(" ").toLowerCase();
        if (!locationText) return false;
        return locationText.includes(q) || qTokens.every((token) => locationText.includes(token));
      });
    }

    if (badgeFilter === "satisfaction_guarantee") result = result.filter((p) => p.satisfaction_guarantee_active);
    else if (badgeFilter === "new_verified") result = result.filter((p) => (p.badges ?? []).some((b) => b.badge_type === "new_verified" && b.status === "active"));

    if (priceFilter !== "any") {
      const maxPrice = Number(priceFilter);
      result = result.filter((p) => {
        const minPrice = Math.min(...(p.provider_services ?? []).filter((s) => s.is_active).map((s) => Number(s.price)));
        return isFinite(minPrice) && minPrice <= maxPrice;
      });
    }

    if (ratingFilter !== "any") {
      const minRating = Number(ratingFilter);
      result = result.filter((p) => p.avg_rating != null && Number(p.avg_rating) >= minRating);
    }

    if (serviceTypeFilter === "home") result = result.filter((p) => p.home_visits_enabled);

    if (availabilityFilter !== "all") {
      // Day of week convention matches provider_weekly_hours:
      //   0 = Monday ... 6 = Sunday
      const now = new Date();
      const todayDow = (now.getDay() + 6) % 7;
      if (availabilityFilter === "today") {
        result = result.filter((p) =>
          (p.provider_weekly_hours ?? []).some((h) => h.day_of_week === todayDow)
        );
      } else if (availabilityFilter === "this_week") {
        // Treat "this week" as "has any working day this week starting today"
        const remaining = new Set<number>();
        for (let i = 0; i < 7; i++) {
          remaining.add((todayDow + i) % 7);
        }
        result = result.filter((p) =>
          (p.provider_weekly_hours ?? []).some((h) => remaining.has(h.day_of_week))
        );
      }
    }

    if (sortBy === "price") {
      result.sort((a, b) => {
        const aMin = Math.min(...(a.provider_services ?? []).filter((s) => s.is_active).map((s) => Number(s.price)));
        const bMin = Math.min(...(b.provider_services ?? []).filter((s) => s.is_active).map((s) => Number(s.price)));
        return (isFinite(aMin) ? aMin : Infinity) - (isFinite(bMin) ? bMin : Infinity);
      });
    } else if (sortBy === "rating") {
      result.sort((a, b) => (b.avg_rating != null ? Number(b.avg_rating) : -1) - (a.avg_rating != null ? Number(a.avg_rating) : -1));
    } else if (hasSearchCoordinates) {
      result.sort((a, b) => {
        const aD = getSearchDistance(a);
        const bD = getSearchDistance(b);
        if (aD != null && bD != null && Math.abs(aD - bD) > 0.05) return aD - bD;
        if (aD != null && bD == null) return -1;
        if (aD == null && bD != null) return 1;
        if (a.is_featured !== b.is_featured) return Number(b.is_featured) - Number(a.is_featured);
        return (b.avg_rating != null ? Number(b.avg_rating) : -1) - (a.avg_rating != null ? Number(a.avg_rating) : -1);
      });
    }

    return result;
  }, [providers, searchQuery, locationQuery, hasSearchCoordinates, badgeFilter, priceFilter, ratingFilter, sortBy, serviceTypeFilter, availabilityFilter]);

  function getMinPrice(p: ProviderCard): number | null {
    const prices = (p.provider_services ?? []).filter((s) => s.is_active).map((s) => Number(s.price));
    return prices.length === 0 ? null : Math.min(...prices);
  }

  function getNextAvailable(p: ProviderCard): string | null {
    // "Next available" is the soonest day of week the provider works,
    // starting from today. This is a cheap approximation — it doesn't
    // account for exceptions or existing bookings, but it's accurate
    // enough for the browse card and fast to compute client-side.
    const workingDays = new Set((p.provider_weekly_hours ?? []).map((h) => h.day_of_week));
    if (workingDays.size === 0) return null;
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const candidate = new Date(today);
      candidate.setDate(candidate.getDate() + i);
      const dow = (candidate.getDay() + 6) % 7;
      if (workingDays.has(dow)) {
        return candidate.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        });
      }
    }
    return null;
  }

  /* -- Sidebar filter group -- */
  function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <div className="py-5 first:pt-0">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/35">{title}</p>
        <div className="space-y-1">{children}</div>
      </div>
    );
  }

  function FilterOption({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
      <button
        onClick={onClick}
        className={`group relative flex w-full items-center gap-3 rounded-2xl px-3 text-left text-[14px] transition-colors duration-150 min-h-[46px] ${
          active ? "bg-[#F6F9FC] font-medium text-[#1a2332]" : "text-[#7C8B99] hover:bg-[#F8FAFC] hover:text-[#1a2332]"
        }`}
      >
        {active && (
          <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#1a2332]" />
        )}
        <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
          active ? "border-[#1a2332] bg-[#1a2332]" : "border-[#1a2332]/15"
        }`}>
          {active && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
        </span>
        {label}
      </button>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
        <div className="flex gap-8 pt-8 pb-16 sm:pt-10 sm:pb-20">

          {/* ── Left sidebar filters ── */}
          <aside className="hidden w-[250px] shrink-0 lg:block">
            <div className="sticky top-[80px]">
              {/* Search */}
              <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1a2332]/20" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or specialty"
                  aria-label="Search providers by name or specialty"
                  className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-8 text-[13px] text-[#1a2332] placeholder:text-[#1a2332]/25 transition-colors duration-200 focus:border-blue-500 focus:outline-none"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#1a2332]/20 hover:text-[#1a2332]/50">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="divide-y divide-gray-100">
                <FilterGroup title="Show">
                  {BADGE_FILTERS.map((f) => (
                    <FilterOption key={f.value} label={f.label} active={badgeFilter === f.value} onClick={() => setBadgeFilter(f.value)} />
                  ))}
                </FilterGroup>

                <FilterGroup title="Price">
                  {PRICE_FILTERS.map((f) => (
                    <FilterOption key={f.value} label={f.label} active={priceFilter === f.value} onClick={() => setPriceFilter(f.value)} />
                  ))}
                </FilterGroup>

                <FilterGroup title="Visit type">
                  <FilterOption label="Any" active={serviceTypeFilter === "any"} onClick={() => setServiceTypeFilter("any")} />
                  <FilterOption label="Home visits" active={serviceTypeFilter === "home"} onClick={() => setServiceTypeFilter("home")} />
                </FilterGroup>

                <FilterGroup title="Availability">
                  {AVAILABILITY_FILTERS.map((f) => (
                    <FilterOption key={f.value} label={f.label} active={availabilityFilter === f.value} onClick={() => setAvailabilityFilter(f.value)} />
                  ))}
                </FilterGroup>
              </div>

              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="mt-5 flex items-center gap-1.5 text-[12px] font-medium text-[#1a2332]/30 transition-colors duration-200 hover:text-[#1a2332]/60"
                >
                  <X className="h-3 w-3" />
                  Clear all filters
                </button>
              )}
            </div>
          </aside>

          {/* ── Main content ── */}
          <div className="min-w-0 flex-1">
            {/* Top bar: count + sort */}
            <div className="mb-6 flex items-center justify-between">
              <p className="text-[13px] text-[#1a2332]/35">
                {filtered.length} pro{filtered.length !== 1 ? "s" : ""}{locationQuery ? ` near ${locationQuery}` : ""}
              </p>

              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort providers"
                  className="h-9 appearance-none rounded-lg border border-gray-200 bg-white pl-3 pr-8 text-[12px] font-medium text-[#1a2332]/60 transition-colors duration-200 focus:border-blue-500 focus:outline-none cursor-pointer"
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#1a2332]/25" />
              </div>
            </div>

            {/* Mobile filter pills (shown below lg) */}
            <div className="sticky top-[73px] z-20 bg-white py-3 mb-5 flex gap-2 overflow-x-auto scrollbar-hide lg:hidden">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1a2332]/20" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or specialty"
                  aria-label="Search providers by name or specialty"
                  className="h-10 w-[180px] shrink-0 rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-[13px] text-[#1a2332] placeholder:text-[#1a2332]/25 focus:outline-none"
                />
              </div>
              {BADGE_FILTERS.filter(f => f.value !== "all").map((f) => (
                <button
                  key={f.value}
                  onClick={() => setBadgeFilter(badgeFilter === f.value ? "all" : f.value)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-[12px] font-medium transition-colors duration-200 ${
                    badgeFilter === f.value ? "bg-[#1a2332] text-white" : "bg-white border border-gray-200 text-[#1a2332]/40"
                  }`}
                >
                  {f.label}
                </button>
              ))}
              <button
                onClick={() => setServiceTypeFilter(serviceTypeFilter === "home" ? "any" : "home")}
                className={`shrink-0 rounded-lg px-3 py-2 text-[12px] font-medium transition-colors duration-200 ${
                  serviceTypeFilter === "home" ? "bg-[#1a2332] text-white" : "bg-white border border-gray-200 text-[#1a2332]/40"
                }`}
              >
                Home visits
              </button>
              {AVAILABILITY_FILTERS.filter(f => f.value !== "all").map((f) => (
                <button
                  key={f.value}
                  onClick={() => setAvailabilityFilter(availabilityFilter === f.value ? "all" : f.value)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-[12px] font-medium transition-colors duration-200 min-h-[44px] ${
                    availabilityFilter === f.value ? "bg-[#1a2332] text-white" : "bg-white border border-gray-200 text-[#1a2332]/40"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Results - single column list */}
            {filtered.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filtered.map((provider, index) => {
                  const user = provider.users;
                  const photos = (provider.portfolio_photos ?? []).sort((a, b) => a.sort_order - b.sort_order);
                  const primaryPhoto = photos[0];
                  const minPrice = getMinPrice(provider);
                  const nextAvailable = getNextAvailable(provider);
                  const distanceMiles = getSearchDistance(provider);
                  const specialties = (provider.provider_specialties ?? []).slice(0, 3).map((s) => SPECIALTY_LABELS[s.specialty] ?? s.specialty);
                  const hasSatisfactionGuarantee = provider.satisfaction_guarantee_active;
                  const hasNewVerified = (provider.badges ?? []).some((b) => b.badge_type === "new_verified" && b.status === "active");

                  return (
                    <motion.div
                      key={provider.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(index * 0.03, 0.24), duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
                    >
                      <Link
                        href={`/providers/${provider.slug}`}
                        className="group flex flex-col overflow-hidden rounded-xl border border-gray-100 bg-white transition-all duration-200 hover:border-gray-200 hover:shadow-sm sm:flex-row"
                      >
                        {/* Images - left side on desktop */}
                        <div className="relative flex shrink-0 gap-0.5 overflow-hidden sm:w-[320px]">
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100 sm:aspect-auto sm:h-[200px] sm:w-full">
                            {primaryPhoto ? (
                              <Image
                                src={primaryPhoto.storage_url}
                                alt={`Work by ${user.full_name}`}
                                fill
                                className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                                sizes="(max-width: 640px) 100vw, 320px"
                                priority={index === 0}
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-gray-200">
                                <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
                                </svg>
                              </div>
                            )}
                            <div className="absolute inset-0 -z-10 bg-gray-100" />

                            {/* Badges */}
                            {(hasSatisfactionGuarantee || hasNewVerified) && (
                              <div className="absolute left-3 top-3 flex gap-1.5">
                                {hasSatisfactionGuarantee && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#1D7A4F] backdrop-blur-sm">
                                    <Shield className="h-2.5 w-2.5" />
                                    Risk-Free
                                  </span>
                                )}
                                {hasNewVerified && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#5B4DA0] backdrop-blur-sm">
                                    <Sparkles className="h-2.5 w-2.5" />
                                    New
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Info - right side */}
                        <div className="flex min-w-0 flex-1 flex-col justify-between p-5">
                          <div>
                            {/* Name + price row */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-gray-100">
                                  {user.avatar_url ? (
                                    <Image src={user.avatar_url} alt={user.full_name} width={36} height={36} className="h-full w-full object-cover" />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-[12px] font-semibold text-[#1a2332]/25">
                                      {user.full_name.charAt(0)}
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-[15px] font-semibold text-[#1a2332]">{user.full_name}</h3>
                                  {specialties.length > 0 && (
                                    <p className="truncate text-[12px] text-[#1a2332]/35">{specialties.join(" · ")}</p>
                                  )}
                                </div>
                              </div>
                              {minPrice != null && (
                                <span className="shrink-0 text-[15px] font-semibold text-[#1a2332]">
                                  from ${minPrice.toFixed(0)}
                                </span>
                              )}
                            </div>

                            {/* Meta */}
                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#1a2332]/30">
                              {provider.avg_rating != null && (
                                <span className="flex items-center gap-1">
                                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                  <span className="text-[#1a2332]/50">{Number(provider.avg_rating).toFixed(1)}</span>
                                  <span>({provider.review_count})</span>
                                </span>
                              )}
                              {provider.salon_neighbourhood && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {provider.salon_neighbourhood}
                                </span>
                              )}
                              {distanceMiles != null && (
                                <span className="text-[#1B6CA8]/60">
                                  {distanceMiles < 10 ? distanceMiles.toFixed(1) : distanceMiles.toFixed(0)} mi away
                                </span>
                              )}
                              {provider.home_visits_enabled && (
                                <span>Home visits available</span>
                              )}
                            </div>
                          </div>

                          {/* Bottom row */}
                          <div className="mt-4 flex items-center justify-between">
                            {nextAvailable ? (
                              <span className="flex items-center gap-1.5 text-[12px] text-[#1B6CA8]/60">
                                <Clock className="h-3 w-3" />
                                Next: {nextAvailable}
                              </span>
                            ) : (
                              <span />
                            )}
                            <span className="flex items-center gap-1.5 text-[12px] font-medium text-[#1a2332]/30 transition-colors duration-200 group-hover:text-[#1a2332]/60">
                              View profile
                              <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center py-24 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100">
                  <SearchX className="h-6 w-6 text-[#1a2332]/15" strokeWidth={1.5} />
                </div>
                <h3 className="text-[16px] font-semibold text-[#1a2332]">No pros match</h3>
                <p className="mt-1.5 max-w-xs text-[13px] text-[#1a2332]/35">
                  Try removing a filter or broadening your search.
                </p>
                <button
                  onClick={resetFilters}
                  className="mt-5 rounded-full bg-[#1a2332] px-5 py-2.5 text-[13px] font-medium text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]"
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
