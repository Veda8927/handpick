"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star, ArrowRight, ArrowLeft } from "lucide-react";
import Navbar from "@/components/shared/navbar";
import Footer from "@/components/shared/footer";
import { toggleFavorite } from "./actions";

interface SavedProvider {
  id: string;
  provider_id: string;
  providers: {
    id: string;
    slug: string;
    avg_rating: number | null;
    review_count: number;
    salon_neighbourhood: string | null;
    users: { full_name: string; avatar_url: string | null };
    provider_specialties: { specialty: string }[];
    provider_services: { custom_name: string | null; price: number; is_active: boolean }[];
    portfolio_photos: { storage_url: string; sort_order: number }[];
  };
}

interface FavoritesClientProps {
  savedProviders: SavedProvider[];
  userId: string;
}

export default function FavoritesClient({ savedProviders }: FavoritesClientProps) {
  const [providers, setProviders] = useState(savedProviders);
  const [removing, setRemoving] = useState<Record<string, boolean>>({});

  async function handleUnsave(providerId: string) {
    setRemoving((s) => ({ ...s, [providerId]: true }));
    const result = await toggleFavorite(providerId, false);
    if (!result.error) {
      setProviders((prev) => prev.filter((p) => p.providers.id !== providerId));
    }
    setRemoving((s) => ({ ...s, [providerId]: false }));
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10 md:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/account"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#1a2332]/30 transition-colors hover:bg-gray-100 hover:text-[#1a2332]/60 min-h-[44px] min-w-[44px]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
              Saved Stylists
            </h1>
            <p className="mt-0.5 text-[13px] text-[#6B7280]">
              {providers.length} saved
            </p>
          </div>
        </div>

        {providers.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-10 rounded-2xl bg-white p-10 text-center shadow-sm sm:p-14"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAFAFA]">
              <Heart className="h-6 w-6 text-[#1a2332]/20" />
            </div>
            <h3 className="text-[16px] font-semibold text-[#1a2332]">No saved stylists yet</h3>
            <p className="mx-auto mt-1.5 max-w-xs text-[13px] text-[#6B7280]">
              Saved stylists will appear here once you heart a profile. Browse stylists to get started!
            </p>
            <Link
              href="/browse"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#1a2332] px-6 text-[13px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]"
            >
              Find a professional <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {providers.map((item, index) => {
              const provider = item.providers;
              const photo = [...(provider.portfolio_photos ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0];
              const minPrice = Math.min(
                ...(provider.provider_services ?? [])
                  .filter((s) => s.is_active)
                  .map((s) => Number(s.price))
              );

              return (
                <motion.div
                  key={provider.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.05, 0.3), duration: 0.2 }}
                  className="group relative overflow-hidden rounded-xl border border-gray-100 bg-white transition-all duration-200 hover:border-gray-200 hover:shadow-sm"
                >
                  {/* Unsave button */}
                  <button
                    onClick={() => handleUnsave(provider.id)}
                    disabled={removing[provider.id]}
                    className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-red-500 backdrop-blur-sm transition-colors duration-200 hover:bg-white min-h-[44px] min-w-[44px]"
                    aria-label="Remove from saved"
                  >
                    <Heart className="h-4 w-4 fill-current" />
                  </button>

                  <Link href={`/providers/${provider.slug}`}>
                    {/* Photo */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                      {photo ? (
                        <Image
                          src={photo.storage_url}
                          alt={`Work by ${provider.users.full_name}`}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          sizes="(max-width: 640px) 100vw, 50vw"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-gray-200">
                          <Heart className="h-8 w-8" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-gray-100">
                          {provider.users.avatar_url ? (
                            <Image
                              src={provider.users.avatar_url}
                              alt={provider.users.full_name}
                              width={32}
                              height={32}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[11px] font-semibold text-[#1a2332]/25">
                              {provider.users.full_name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-[15px] font-semibold text-[#1a2332]">
                            {provider.users.full_name}
                          </h3>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-[12px]">
                        <div className="flex items-center gap-3 text-[#6B7280]">
                          {provider.avg_rating != null && (
                            <span className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {Number(provider.avg_rating).toFixed(1)}
                            </span>
                          )}
                          {provider.salon_neighbourhood && (
                            <span>{provider.salon_neighbourhood}</span>
                          )}
                        </div>
                        {isFinite(minPrice) && (
                          <span className="font-semibold text-[#1a2332]">from ${minPrice.toFixed(0)}</span>
                        )}
                      </div>

                      <Link
                        href={`/book/${provider.slug}`}
                        className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#1a2332] text-[12px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]"
                      >
                        Book <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
