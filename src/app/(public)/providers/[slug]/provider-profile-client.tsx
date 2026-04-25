"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Star, MapPin, Clock, ArrowLeft, ArrowRight, ExternalLink, Shield, Sparkles, Home, ChevronRight } from "lucide-react";
import Navbar from "@/components/shared/navbar";
import Footer from "@/components/shared/footer";
import { CleanTestimonial } from "@/components/ui/clean-testimonial";
import { SPECIALTY_LABELS, PHOTO_CATEGORY_LABELS } from "@/config/specialties";

interface ProviderData {
  id: string;
  slug: string;
  bio: string | null;
  years_experience: number | null;
  instagram_url: string | null;
  cover_url: string | null;
  salon_neighbourhood: string | null;
  home_visits_enabled: boolean;
  home_visit_radius_miles: number | null;
  home_visit_surcharge: number | null;
  avg_rating: number | null;
  review_count: number;
  profile_views: number;
  users: { full_name: string; avatar_url: string | null };
  provider_specialties: { specialty: string }[];
  portfolio_photos: {
    id: string;
    storage_url: string;
    category: string;
    sort_order: number;
    pair_id: string | null;
  }[];
  provider_services: {
    id: string;
    custom_name: string | null;
    description: string | null;
    price: number;
    duration_mins: number;
    home_visit_available: boolean;
    is_active: boolean;
    sort_order: number;
    group_id: string | null;
  }[];
  badges: { badge_type: string; status: string }[];
}

interface RatingData {
  id: string;
  stars: number;
  review_text: string | null;
  provider_response: string | null;
  users: { full_name: string } | null;
}

interface ServiceGroupData {
  id: string;
  provider_id: string;
  name: string;
  sort_order: number;
}

interface ProviderProfileClientProps {
  provider: ProviderData;
  ratings: RatingData[];
  serviceGroups: ServiceGroupData[];
}

export default function ProviderProfileClient({
  provider,
  ratings,
  serviceGroups,
}: ProviderProfileClientProps) {
  const user = provider.users;
  const specialties = provider.provider_specialties ?? [];
  const allPhotos = (provider.portfolio_photos ?? []).sort((a, b) => a.sort_order - b.sort_order);

  // Group before/after pairs by pair_id
  const pairedIds = new Set<string>();
  const photoPairs = new Map<string, typeof allPhotos>();
  for (const photo of allPhotos) {
    if (photo.pair_id) {
      if (!photoPairs.has(photo.pair_id)) photoPairs.set(photo.pair_id, []);
      photoPairs.get(photo.pair_id)!.push(photo);
      pairedIds.add(photo.id);
    }
  }
  const soloPhotos = allPhotos.filter((p) => !pairedIds.has(p.id));
  const photos = allPhotos;
  const services = (provider.provider_services ?? [])
    .filter((s) => s.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const badges = (provider.badges ?? []).filter((b) => b.status === "active");

  const hasSatisfactionGuarantee = badges.some((b) => b.badge_type === "satisfaction_guarantee");
  const hasNewVerified = badges.some((b) => b.badge_type === "new_verified");

  const specialtyLine = specialties
    .map((s) => SPECIALTY_LABELS[s.specialty] ?? s.specialty)
    .join(" · ");

  // Build testimonial data from ratings
  const testimonialData = ratings
    .filter((r) => r.review_text)
    .map((r) => ({
      quote: r.review_text!,
      author: r.users?.full_name ?? "Customer",
      role: `${r.stars} stars`,
      avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(r.users?.full_name ?? "C")}&backgroundColor=e8e8e8&textColor=1a2332`,
    }));

  return (
    <div
      className="min-h-screen bg-white pb-28 md:pb-0"
    >
      <Navbar />

      {/* ── Cover photo banner ── */}
      {provider.cover_url ? (
        <div className="relative h-48 w-full overflow-hidden md:h-64">
          <Image
            src={provider.cover_url}
            alt={`Cover photo for ${user.full_name}`}
            fill
            className="object-cover rounded-b-xl"
            sizes="100vw"
            priority
          />
          <div className="absolute inset-0 rounded-b-xl bg-black/10" />
          <Link
            href="/browse"
            className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1a2332]/60 backdrop-blur-sm transition-colors duration-200 hover:bg-white hover:text-[#1a2332] sm:left-6 min-h-[44px] min-w-[44px]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      ) : photos.length > 0 ? (
        <div className="relative h-[280px] overflow-hidden bg-gray-100 sm:h-[360px] md:h-[420px]">
          <Image
            src={photos[0].storage_url}
            alt={`Work by ${user.full_name}`}
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
          <div className="absolute inset-0 bg-black/15" />
          <Link
            href="/browse"
            className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1a2332]/60 backdrop-blur-sm transition-colors duration-200 hover:bg-white hover:text-[#1a2332] sm:left-6 min-h-[44px] min-w-[44px]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="relative h-48 w-full overflow-hidden rounded-b-xl bg-gray-100 md:h-64">
          <Link
            href="/browse"
            className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1a2332]/60 backdrop-blur-sm transition-colors duration-200 hover:bg-white hover:text-[#1a2332] sm:left-6 min-h-[44px] min-w-[44px]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* ── Profile card - overlaps hero ── */}
      <div className="mx-auto max-w-5xl px-4 md:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
          className={`relative ${provider.cover_url || photos.length > 0 ? "-mt-20" : "mt-6"} rounded-xl border border-gray-100 bg-white p-6 sm:p-8`}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-5">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-gray-100 ring-4 ring-white shadow-sm sm:h-24 sm:w-24">
                {user.avatar_url ? (
                  <Image src={user.avatar_url} alt={user.full_name} fill className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-[#1a2332]/20">
                    {user.full_name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
                  {user.full_name}
                </h1>
                {specialtyLine && <p className="mt-0.5 text-[13px] text-[#1a2332]/35">{specialtyLine}</p>}
                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[13px]">
                  {provider.avg_rating != null && (
                    <span className="flex items-center gap-1 font-medium text-[#1a2332]/60">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {Number(provider.avg_rating).toFixed(1)}
                      <span className="font-normal text-[#1a2332]/25">({provider.review_count})</span>
                    </span>
                  )}
                  {provider.salon_neighbourhood && (
                    <span className="flex items-center gap-1 text-[#1a2332]/30">
                      <MapPin className="h-3.5 w-3.5" /> {provider.salon_neighbourhood}
                    </span>
                  )}
                  {provider.years_experience != null && (
                    <span className="text-[#1a2332]/25">{provider.years_experience}+ years</span>
                  )}
                </div>
                {(hasSatisfactionGuarantee || hasNewVerified) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {hasSatisfactionGuarantee && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#1D7A4F]/8 px-2.5 py-1 text-[11px] font-semibold text-[#1D7A4F]">
                        <Shield className="h-3 w-3" /> Risk-Free
                      </span>
                    )}
                    {hasNewVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#5B4DA0]/8 px-2.5 py-1 text-[11px] font-semibold text-[#5B4DA0]">
                        <Sparkles className="h-3 w-3" /> New
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
            <Link
              href={`/book/${provider.slug}`}
              className="hidden h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#1a2332] px-7 text-[13px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] md:inline-flex min-h-[44px]"
            >
              Book now <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {provider.bio && (
            <p className="mt-5 border-t border-gray-100 pt-5 text-[14px] leading-relaxed text-[#1a2332]/45">
              {provider.bio}
            </p>
          )}
        </motion.div>

        {/* ── Photo carousel - 3 visible, right arrow ── */}
        {photos.length > 1 && (
          <section className="relative mt-10">
            <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">Portfolio</h2>

            <div className="relative">
              {/* Before/After pairs */}
              {photoPairs.size > 0 && (
                <div className="space-y-4 mb-4">
                  {Array.from(photoPairs.entries()).map(([pairId, pairPhotos]) => {
                    if (pairPhotos.length < 2) return null;
                    const before = pairPhotos[0];
                    const after = pairPhotos[1];
                    return (
                      <motion.div
                        key={pairId}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="grid grid-cols-2 gap-2"
                      >
                        <div className="group relative overflow-hidden rounded-xl bg-gray-100">
                          <div className="relative aspect-[3/4]">
                            <Image
                              src={before.storage_url}
                              alt="Before"
                              fill
                              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                              sizes="(max-width: 640px) 180px, 25vw"
                            />
                            <div className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                              Before
                            </div>
                          </div>
                        </div>
                        <div className="group relative overflow-hidden rounded-xl bg-gray-100">
                          <div className="relative aspect-[3/4]">
                            <Image
                              src={after.storage_url}
                              alt="After"
                              fill
                              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                              sizes="(max-width: 640px) 180px, 25vw"
                            />
                            <div className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                              After
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Solo photos (no pair_id) */}
              <div
                className="columns-2 md:columns-3 gap-3 space-y-3"
              >
                {soloPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    data-photo-card
                    className="group relative break-inside-avoid overflow-hidden rounded-xl bg-gray-100"
                  >
                    <div className="relative aspect-[3/4]">
                      <Image
                        src={photo.storage_url}
                        alt="Portfolio work"
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        sizes="(max-width: 640px) 240px, 33vw"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent px-4 pb-3 pt-10">
                        <span className="text-[12px] font-medium text-white/90">
                          {PHOTO_CATEGORY_LABELS[photo.category] ?? "Portfolio"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── Services (grouped by provider's menu groups) ── */}
        {services.length > 0 && (() => {
          const byGroup = new Map<string, typeof services>();
          const orphans: typeof services = [];
          for (const s of services) {
            const gid = s.group_id;
            if (gid) {
              if (!byGroup.has(gid)) byGroup.set(gid, []);
              byGroup.get(gid)!.push(s);
            } else {
              orphans.push(s);
            }
          }
          const orderedGroups = serviceGroups
            .map((g) => ({ group: g, rows: byGroup.get(g.id) ?? [] }))
            .filter((x) => x.rows.length > 0);
          if (orphans.length > 0) {
            orderedGroups.push({
              group: {
                id: "__orphans__",
                provider_id: "",
                name: orderedGroups.length === 0 ? "Services" : "More",
                sort_order: 999,
              },
              rows: orphans,
            });
          }
          return (
            <section className="mt-10 space-y-8">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">Services</h2>
              {orderedGroups.map(({ group, rows }) => (
                <div key={group.id}>
                  {orderedGroups.length > 1 && (
                    <h3 className="mb-2 text-[13px] font-semibold text-[#1a2332]">{group.name}</h3>
                  )}
                  <div className="overflow-hidden rounded-xl border border-gray-100 bg-white divide-y divide-gray-50">
                    {rows.map((service) => (
                      <div key={service.id} className="flex items-center justify-between gap-4 px-5 py-5 sm:px-6">
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-medium text-[#1a2332]">
                            {service.custom_name ?? "Service"}
                          </p>
                          {service.description && (
                            <p className="mt-0.5 text-[13px] text-[#1a2332]/30 line-clamp-1">{service.description}</p>
                          )}
                          <div className="mt-1.5 flex items-center gap-3 text-[12px] text-[#1a2332]/25">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {service.duration_mins} min
                            </span>
                            {service.home_visit_available && (
                              <span className="flex items-center gap-1 text-[#1B6CA8]/50">
                                <Home className="h-3 w-3" /> Home visits
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-[16px] font-semibold tabular-nums text-[#1a2332]">
                            ${Number(service.price).toFixed(0)}
                          </span>
                          <Link
                            href={`/book/${provider.slug}?service=${service.id}`}
                            className="flex h-10 items-center gap-1 rounded-full bg-[#1a2332] px-5 text-[12px] font-medium text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]"
                          >
                            Book <ChevronRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          );
        })()}

        {/* ── Location + Instagram ── */}
        <section className="mt-10 flex flex-col gap-4 sm:flex-row">
          {provider.salon_neighbourhood && (
            <div className="flex-1 rounded-xl border border-gray-100 bg-white p-5">
              <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">Location</h2>
              <p className="flex items-center gap-2 text-[14px] text-[#1a2332]/60">
                <MapPin className="h-4 w-4 shrink-0 text-[#1a2332]/20" /> {provider.salon_neighbourhood}
              </p>
              {provider.home_visits_enabled && (
                <p className="mt-2 pl-6 text-[13px] text-[#1a2332]/30">
                  Travels up to {provider.home_visit_radius_miles} mi
                  {(provider.home_visit_surcharge ?? 0) > 0 && (
                    <span> · +${Number(provider.home_visit_surcharge).toFixed(0)} travel fee</span>
                  )}
                </p>
              )}
            </div>
          )}
          {provider.instagram_url && (
            <a
              href={provider.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-xl border border-gray-100 bg-white p-5 text-[14px] font-medium text-[#1a2332]/40 shadow-sm transition-colors duration-200 hover:text-[#1a2332]/60"
            >
              <ExternalLink className="h-4 w-4" /> View on Instagram
            </a>
          )}
        </section>

        {/* ── Reviews - Clean Testimonial component ── */}
        <section className="mt-12">
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">
            Reviews
            {provider.review_count > 0 && (
              <span className="ml-1.5 normal-case tracking-normal text-[#1a2332]/20">({provider.review_count})</span>
            )}
          </h2>

          {testimonialData.length > 0 ? (
            <div className="rounded-xl border border-gray-100 bg-white">
              <CleanTestimonial testimonials={testimonialData} />
            </div>
          ) : (
            <div className="rounded-xl border border-gray-100 bg-white p-8 text-center">
              <p className="text-[13px] text-[#1a2332]/25">No reviews yet - be one of the first</p>
            </div>
          )}
        </section>

        <div className="pb-12" />
      </div>

      <Footer />

      {/* Sticky CTA - mobile */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-100/80 bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden">
        <Link
          href={`/book/${provider.slug}`}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97]"
        >
          Book now <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
