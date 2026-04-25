"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CATEGORY_GROUPS } from "@/config/categories";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ChevronRight,
  Scissors, Home, ChefHat, Wrench, Heart, Camera, GraduationCap, Truck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import Navbar from "@/components/shared/navbar";
import Footer from "@/components/shared/footer";

const ICONS: Record<string, LucideIcon> = {
  beauty: Scissors, home: Home, food: ChefHat, trades: Wrench,
  wellness: Heart, creative: Camera, education: GraduationCap, errands: Truck,
};

const SUB_IMAGES: Record<string, string> = {
  hair_stylists:      "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&h=520&fit=crop&q=80",
  barbers:            "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=400&h=520&fit=crop&q=80",
  makeup_artists:     "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=400&h=520&fit=crop&q=80",
  braids:             "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=400&h=520&fit=crop&q=80",
  house_cleaners:     "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&h=520&fit=crop&q=80",
  car_detailers:      "https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=400&h=520&fit=crop&q=80",
  painters:           "https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=400&h=520&fit=crop&q=80",
  pressure_washers:   "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=400&h=520&fit=crop&q=80",
  landscapers:        "https://images.unsplash.com/photo-1558904541-efa843a96f01?w=400&h=520&fit=crop&q=80",
  private_chefs:      "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=400&h=520&fit=crop&q=80",
  bakers:             "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=520&fit=crop&q=80",
  electricians:       "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&h=520&fit=crop&q=80",
  plumbers:           "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=400&h=520&fit=crop&q=80",
  handymen:           "https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=400&h=520&fit=crop&q=80",
  personal_trainers:  "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&h=520&fit=crop&q=80",
  yoga_instructors:   "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&h=520&fit=crop&q=80",
  massage_therapists: "https://images.unsplash.com/photo-1600334089648-b0d9d3028eb2?w=400&h=520&fit=crop&q=80",
  photographers:      "https://images.unsplash.com/photo-1554048612-b6a482bc67e5?w=400&h=520&fit=crop&q=80",
  videographers:      "https://images.unsplash.com/photo-1579165466741-7f35e4755660?w=400&h=520&fit=crop&q=80",
  decorators:         "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=400&h=520&fit=crop&q=80",
  tutors:             "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400&h=520&fit=crop&q=80",
  music_teachers:     "https://images.unsplash.com/photo-1514119412350-e174d90d585e?w=400&h=520&fit=crop&q=80",
  language_instructors:"https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=400&h=520&fit=crop&q=80",
  personal_drivers:   "https://images.unsplash.com/photo-1449965408869-ebd3fee7710d?w=400&h=520&fit=crop&q=80",
  pickup_delivery:    "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=400&h=520&fit=crop&q=80",
  grocery_runners:    "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=520&fit=crop&q=80",
};

export default function CategoriesPage() {
  const router = useRouter();
  const [activeSlug, setActiveSlug] = useState(CATEGORY_GROUPS[0].slug);
  const activeGroup = CATEGORY_GROUPS.find((g) => g.slug === activeSlug)!;

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 md:px-6 lg:px-8">
        <div className="flex min-h-[calc(100vh-160px)] items-start gap-8 pt-8 pb-16 sm:pt-10 sm:pb-20">

          {/* ── Left sidebar - category navigation ── */}
          <aside className="hidden w-[250px] shrink-0 lg:block">
            <div className="sticky top-[80px]">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/35">Categories</p>
              <nav className="space-y-1">
                {CATEGORY_GROUPS.map((group) => {
                  const isActive = activeSlug === group.slug;
                  const Icon = ICONS[group.slug] ?? Scissors;
                  return (
                    <button
                      key={group.slug}
                      onClick={() => setActiveSlug(group.slug)}
                      className={cn(
                        "group relative flex w-full items-center gap-3 rounded-2xl px-3 text-left text-[14px] transition-colors duration-150 min-h-[46px]",
                        isActive
                          ? "bg-[#F6F9FC] font-medium text-[#1a2332]"
                          : "text-[#7C8B99] hover:bg-[#F8FAFC] hover:text-[#1a2332]"
                      )}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#1a2332]" />
                      )}
                      <Icon className={cn("h-[18px] w-[18px] shrink-0", isActive ? "text-[#1a2332]/55" : "text-[#1a2332]/20")} />
                      {group.name}
                      {group.available && (
                        <span className={cn("ml-auto h-2 w-2 shrink-0 rounded-full", isActive ? "bg-emerald-500" : "bg-emerald-400/30")} />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* ── Main content ── */}
          <div className="min-w-0 flex-1">
            {/* Mobile category pills */}
            <div className="mb-6 flex gap-2 overflow-x-auto scrollbar-hide lg:hidden">
              {CATEGORY_GROUPS.map((group) => {
                const isActive = activeSlug === group.slug;
                const Icon = ICONS[group.slug] ?? Scissors;
                return (
                  <button
                    key={group.slug}
                    onClick={() => setActiveSlug(group.slug)}
                    className={cn(
                      "shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-medium transition-colors duration-200",
                      isActive
                        ? "bg-[#1a2332] text-white"
                        : "text-[#1a2332]/30 hover:text-[#1a2332]/50"
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    {group.name}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlug}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                {/* Heading */}
                <div className="mb-6">
                  <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
                    {activeGroup.name}
                  </h1>
                  <p className="mt-1 text-[13px] text-[#1a2332]/30">
                    {activeGroup.description}
                  </p>
                </div>

                {/* Service cards - vertical, 2 columns */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {activeGroup.categories.map((cat, idx) => {
                    const isAvailable = cat.available;
                    const img = SUB_IMAGES[cat.slug] ?? "";

                    return (
                      <motion.div
                        key={cat.slug}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04, duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
                        onClick={() => isAvailable && router.push(`/browse?q=${cat.slug}`)}
                        className={cn(
                          "group overflow-hidden rounded-xl border border-gray-100 bg-white transition-all duration-200",
                          isAvailable ? "cursor-pointer hover:border-gray-200 hover:shadow-sm" : "opacity-55"
                        )}
                      >
                        {/* Image */}
                        <div className="relative aspect-[3/2] overflow-hidden bg-gray-100">
                          <Image
                            src={img}
                            alt={cat.label}
                            fill
                            className={cn(
                              "object-cover transition-transform duration-300 group-hover:scale-[1.03]",
                              !isAvailable && "grayscale"
                            )}
                            sizes="(max-width: 640px) 100vw, 50vw"
                          />
                          <div className="absolute inset-0 -z-10 bg-gray-100" />
                        </div>

                        {/* Text */}
                        <div className="p-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-[15px] font-semibold text-[#1a2332]">{cat.label}</h3>
                            {isAvailable && (
                              <ChevronRight className="h-4 w-4 text-[#1a2332]/20 transition-all group-hover:text-[#1a2332]/50 group-hover:translate-x-0.5" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[12px] text-[#6B7280]">{cat.description}</p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
