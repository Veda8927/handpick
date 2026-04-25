"use client";

/**
 * Repainted 2-pane category browser.
 * Keeps the original left-pane/right-cards interaction (wheel-scroll,
 * animated category change) but drops the 8 pastel gradients in favor
 * of a unified ink-on-white glass panel with the hero's #D6E8F5 radial
 * wash. Category identity is expressed with a tiny accent dot from a
 * tamed 3-color system.
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Scissors, Home, ChefHat, Wrench, Heart,
  Camera, GraduationCap, Truck, Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE_DEFAULT, DURATION_DEFAULT } from "@/lib/theme";
import { CATEGORY_GROUPS } from "@/config/categories";
import { useRouter } from "next/navigation";
import Image from "next/image";
import type { LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  beauty: Scissors, home: Home, food: ChefHat, trades: Wrench,
  wellness: Heart, creative: Camera, education: GraduationCap, errands: Truck,
};

const SUB_IMAGES: Record<string, string> = {
  hair_stylists: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&h=520&fit=crop&q=80",
  barbers: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=400&h=520&fit=crop&q=80",
  makeup_artists: "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=400&h=520&fit=crop&q=80",
  braids: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=400&h=520&fit=crop&q=80",
  house_cleaners: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&h=520&fit=crop&q=80",
  car_detailers: "https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=400&h=520&fit=crop&q=80",
  painters: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=400&h=520&fit=crop&q=80",
  pressure_washers: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=400&h=520&fit=crop&q=80",
  landscapers: "https://images.unsplash.com/photo-1558904541-efa843a96f01?w=400&h=520&fit=crop&q=80",
  private_chefs: "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=400&h=520&fit=crop&q=80",
  bakers: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=520&fit=crop&q=80",
  electricians: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&h=520&fit=crop&q=80",
  plumbers: "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=400&h=520&fit=crop&q=80",
  handymen: "https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=400&h=520&fit=crop&q=80",
  personal_trainers: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&h=520&fit=crop&q=80",
  yoga_instructors: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&h=520&fit=crop&q=80",
  massage_therapists: "https://images.unsplash.com/photo-1600334089648-b0d9d3028eb2?w=400&h=520&fit=crop&q=80",
  photographers: "https://images.unsplash.com/photo-1554048612-b6a482bc67e5?w=400&h=520&fit=crop&q=80",
  videographers: "https://images.unsplash.com/photo-1579165466741-7f35e4755660?w=400&h=520&fit=crop&q=80",
  decorators: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=400&h=520&fit=crop&q=80",
  tutors: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400&h=520&fit=crop&q=80",
  music_teachers: "https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=400&h=520&fit=crop&q=80",
  language_instructors: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=400&h=520&fit=crop&q=80",
  personal_drivers: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=400&h=520&fit=crop&q=80",
  pickup_delivery: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=400&h=520&fit=crop&q=80",
  grocery_runners: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=520&fit=crop&q=80",
};

const ITEM_HEIGHT = 56;
const DEFAULT_CAROUSEL_SIZE = { itemWidth: 196, fadeWidth: 220, maxWidth: 1060 };

// Responsive sizing for the horizontal category row
function getResponsiveSize(width: number) {
  if (width < 640) return { itemWidth: 150, fadeWidth: 70, maxWidth: 440 };
  if (width < 1024) return { itemWidth: 172, fadeWidth: 140, maxWidth: 720 };
  return DEFAULT_CAROUSEL_SIZE;
}
const wrap = (min: number, max: number, v: number) => {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
};

export default function CategoryCarousel() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [size, setSize] = useState(DEFAULT_CAROUSEL_SIZE);
  const subScrollRef = useRef<HTMLDivElement>(null);
  const leftPanelRef = useRef<HTMLDivElement>(null);
  const wheelCooldown = useRef(false);

  // Track viewport width so itemWidth / fadeWidth / maxWidth stay responsive
  useEffect(() => {
    const update = () => setSize(getResponsiveSize(window.innerWidth));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const count = CATEGORY_GROUPS.length;
  const currentIndex = ((step % count) + count) % count;
  const activeGroup = CATEGORY_GROUPS[currentIndex];

  useEffect(() => {
    subScrollRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [currentIndex]);

  const handleChipClick = (index: number) => {
    const forwardDiff = (index - currentIndex + count) % count;
    const backwardDiff = (currentIndex - index + count) % count;
    if (forwardDiff <= backwardDiff) {
      setStep((s) => s + forwardDiff);
    } else {
      setStep((s) => s - backwardDiff);
    }
  };

  useEffect(() => {
    const el = leftPanelRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (wheelCooldown.current) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) > 5) {
        wheelCooldown.current = true;
        setStep((s) => s + (delta > 0 ? 1 : -1));
        setTimeout(() => { wheelCooldown.current = false; }, 400);
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Touch swipe (mobile / tablet / touch-screen laptops) — vertical drag steps categories
  useEffect(() => {
    const el = leftPanelRef.current;
    if (!el) return;

    let touchStartX = 0;
    let touchStartY = 0;
    let lastDelta = 0;
    const STEP_THRESHOLD = 56; // px of drag per step

    const onTouchStart = (e: TouchEvent) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      lastDelta = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      const dx = touchStartX - e.touches[0].clientX;
      const dy = touchStartY - e.touches[0].clientY;
      // Whichever axis has traveled further wins — supports horizontal swipe on
      // the horizontal layout and vertical swipe on the mobile fallback.
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      const stepCount = Math.trunc(delta / STEP_THRESHOLD);
      if (stepCount !== lastDelta) {
        const diff = stepCount - lastDelta;
        setStep((s) => s + diff);
        lastDelta = stepCount;
      }
      e.preventDefault();
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  return (
    <div className="w-full">
      {/* ─── ALL SCREENS: horizontal categories on top + centered cards below ─── */}
      <div
        className="relative flex flex-col items-center gap-6 sm:gap-8 lg:gap-10"
        style={{ minHeight: "420px" }}
      >
        {/* ─── TOP ROW: horizontal cycling category pills ─── */}
        <div
          ref={leftPanelRef}
          className="relative z-20 h-[88px] w-full sm:h-[92px] lg:h-[96px]"
          style={{
            maxWidth: size.maxWidth,
            overflowX: "clip",
            overflowY: "visible",
          }}
        >
          {/* Left edge fade */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 z-40"
            style={{
              width: size.fadeWidth,
              background:
                "linear-gradient(90deg, #ffffff 0%, rgba(255,255,255,0.92) 28%, rgba(255,255,255,0.55) 60%, rgba(255,255,255,0) 100%)",
            }}
          />
          {/* Right edge fade */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 z-40"
            style={{
              width: size.fadeWidth,
              background:
                "linear-gradient(270deg, #ffffff 0%, rgba(255,255,255,0.92) 28%, rgba(255,255,255,0.55) 60%, rgba(255,255,255,0) 100%)",
            }}
          />

          {CATEGORY_GROUPS.map((group, index) => {
            const isActive = index === currentIndex;
            const distance = index - currentIndex;
            const wrappedDistance = wrap(-(count / 2), count / 2, distance);
            const Icon = ICONS[group.slug] ?? Scissors;

            return (
              <motion.div
                key={group.slug}
                style={{
                  top: "50%",
                  left: "50%",
                  width: size.itemWidth,
                  height: ITEM_HEIGHT,
                  marginLeft: -size.itemWidth / 2,
                  marginTop: -ITEM_HEIGHT / 2,
                }}
                animate={{
                  x: wrappedDistance * size.itemWidth,
                  opacity: 1 - Math.abs(wrappedDistance) * 0.3,
                }}
                transition={{ duration: 0.28, ease: [0.25, 1, 0.5, 1] }}
                className="absolute flex items-center justify-center"
              >
                <button
                  onClick={() => handleChipClick(index)}
                  className={cn(
                    "flex h-full w-full items-center justify-center gap-2 rounded-full border px-3 transition-all duration-400 sm:gap-2.5 sm:px-4",
                    isActive
                      ? "z-10 border-[#1a2332] bg-[#1a2332] text-white shadow-[0_6px_18px_rgba(26,35,50,0.22)]"
                      : "border-[#1a2332]/10 bg-white/70 text-[#1a2332]/55 backdrop-blur-sm hover:border-[#1a2332]/20 hover:bg-white hover:text-[#1a2332]/80",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4",
                      isActive ? "text-white" : "text-[#1a2332]/35",
                    )}
                  />
                  <span className="whitespace-nowrap text-[12px] font-medium tracking-tight sm:text-[13px]">
                    {group.name}
                  </span>
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* ─── BOTTOM: sub-category cards, centered ─── */}
        <div className="relative z-20 w-full overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeGroup.slug}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.28, ease: EASE_DEFAULT }}
              className="w-full"
            >
              <div
                ref={subScrollRef}
                className="mx-auto flex w-fit gap-4 overflow-x-auto scroll-smooth py-6 scrollbar-hide"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                {activeGroup.categories.map((cat, idx) => (
                  <CategoryPhotoCard
                    key={cat.slug}
                    cat={cat}
                    idx={idx}
                    onClick={() => cat.available && router.push(`/browse?q=${cat.slug}`)}
                  />
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

interface CategoryPhotoCardProps {
  cat: { slug: string; label: string; description: string; available: boolean };
  idx: number;
  onClick: () => void;
}

function CategoryPhotoCard({ cat, idx, onClick }: CategoryPhotoCardProps) {
  const isAvailable = cat.available;
  const img = SUB_IMAGES[cat.slug] ?? "";

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.06, duration: DURATION_DEFAULT, ease: EASE_DEFAULT }}
      onClick={onClick}
      whileTap={isAvailable ? { scale: 0.97 } : undefined}
      className={cn(
        "group/card relative shrink-0 overflow-hidden rounded-2xl text-left transition-all duration-300",
        isAvailable
          ? "cursor-pointer shadow-[0_2px_12px_rgba(26,35,50,0.08)] hover:-translate-y-1 hover:shadow-[0_10px_28px_rgba(26,35,50,0.14)]"
          : "cursor-default shadow-[0_1px_6px_rgba(26,35,50,0.04)]",
      )}
      style={{
        width: "clamp(172px, 44vw, 210px)",
        height: "clamp(230px, 58vw, 275px)",
      }}
    >
      <div className={cn("absolute inset-0", !isAvailable && "opacity-60 grayscale")}>
        <Image
          src={img}
          alt={cat.label}
          fill
          sizes="(max-width: 640px) 44vw, 210px"
          className="object-cover"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

      <div className="relative z-20 flex h-full flex-col justify-between p-4">
        <div className="flex justify-end">
          {isAvailable && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#D6E8F5] px-2 py-0.5 text-[9px] font-semibold text-[#1a2332] shadow-sm">
              <Shield className="h-2.5 w-2.5" aria-hidden="true" />
              Available
            </span>
          )}
        </div>
        <div>
          <p className="text-[15px] font-semibold leading-tight text-white drop-shadow-md">
            {cat.label}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-white/70">
            {cat.description}
          </p>
        </div>
      </div>
    </motion.button>
  );
}
