"use client";

import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect, useLayoutEffect } from "react";
import {
  Search, Star, Shield, Sparkles,
  ChevronRight, ArrowRight, Navigation,
} from "lucide-react";
import { FlowButton } from "@/components/ui/flow-button";
import { GlassButton } from "@/components/ui/glass-button";
import { APP_CONFIG } from "@/config/app";
import Navbar from "@/components/shared/navbar";
import Footer from "@/components/shared/footer";
import SplitText from "@/components/shared/split-text";
import StoryIntro, {
  markStoryPlayedThisSession,
  hasStoryPlayed,
} from "@/components/shared/story-intro";
import ScrollReveal from "@/components/shared/scroll-reveal";
import CategoryCarousel from "@/components/shared/category-carousel";
import { CATEGORY_GROUPS } from "@/config/categories";
import { SPECIALTY_LABELS } from "@/config/specialties";

// Flat list of service labels for hero autocomplete
const ALL_SERVICES = CATEGORY_GROUPS.flatMap((g) =>
  g.categories.map((c) => ({ label: c.label, slug: c.slug, available: c.available, group: g.name }))
);

interface SearchLocationMeta {
  label: string;
  postcode: string;
  lat: number | null;
  lng: number | null;
}

interface ProviderCard {
  id: string;
  slug: string;
  avg_rating: number | null;
  review_count: number;
  satisfaction_guarantee_active: boolean;
  users: { full_name: string; avatar_url: string | null };
  provider_specialties: { specialty: string }[];
  portfolio_photos: { storage_url: string; sort_order: number }[];
  badges: { badge_type: string; status: string }[];
}

interface HomeClientProps {
  featured: ProviderCard[];
  newVerified: ProviderCard[];
}

const HERO_HEADLINE = "You pick who does the work";

export default function HomeClient({ featured }: HomeClientProps) {
  const router = useRouter();
  const featuredWithPhotos = featured.filter((p) => (p.portfolio_photos ?? []).length > 0);
  const [searchQuery, setSearchQuery] = useState("");
  const [location, setLocation] = useState("");
  const [zipcode, setZipcode] = useState("");
  const [showServiceDropdown, setShowServiceDropdown] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [searching, setSearching] = useState(false);
  // All story-related state must start as `false` so the server-rendered
  // markup matches the first client render (no hydration mismatch).
  // A useLayoutEffect below syncs with sessionStorage *before* first paint,
  // so returning-tab refreshes never show the story flashing in.
  const [logoLanded, setLogoLanded] = useState(false);
  const [storyDone, setStoryDone] = useState(false);
  const [heroHoldActive, setHeroHoldActive] = useState(false);
  const [heroElementsVisible, setHeroElementsVisible] = useState(false);
  const [headlineRevealing, setHeadlineRevealing] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<SearchLocationMeta | null>(null);
  const storyWasDoneOnMount = useRef(false);

  useLayoutEffect(() => {
    if (hasStoryPlayed()) {
      setLogoLanded(true);
      setStoryDone(true);
      setHeroElementsVisible(true);
      storyWasDoneOnMount.current = true;
    }
  }, []);
  const pendingHeroScrollTop = useRef<number | null>(null);
  const serviceRef = useRef<HTMLDivElement>(null);

  const getLenis = () => (
    (window as Window & {
      lenis?: {
        scrollTo?: (target: number, options?: { duration?: number; immediate?: boolean; force?: boolean }) => void;
        stop?: () => void;
        start?: () => void;
      };
    }).lenis
  );

  useLayoutEffect(() => {
    if (hasStoryPlayed()) return;
    if (typeof window === "undefined") return;

    const previousScrollRestoration =
      "scrollRestoration" in window.history ? window.history.scrollRestoration : null;

    if (previousScrollRestoration) {
      window.history.scrollRestoration = "manual";
    }

    const resetStoryScroll = () => {
      window.scrollTo({ top: 0, behavior: "auto" });
      getLenis()?.scrollTo?.(0, { immediate: true, force: true });
    };

    resetStoryScroll();
    const frame = window.requestAnimationFrame(resetStoryScroll);

    return () => {
      window.cancelAnimationFrame(frame);
      if (previousScrollRestoration) {
        window.history.scrollRestoration = previousScrollRestoration;
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (hasStoryPlayed()) return;
    if (typeof window === "undefined") return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!reducedMotion.matches) return;

    markStoryPlayedThisSession();
    storyWasDoneOnMount.current = true;
    setLogoLanded(true);
    setStoryDone(true);
    setHeroHoldActive(false);
    setHeroElementsVisible(true);
    setHeadlineRevealing(true);

    const lenis = getLenis();
    lenis?.start?.();
  }, []);

  // When the story unmounts, the document loses 650vh instantly.
  // Preserve the hero handoff by correcting scroll before the browser paints.
  useLayoutEffect(() => {
    // On back-navigation, story was already done - ensure Lenis is running
    if (storyWasDoneOnMount.current) {
      const lenis = getLenis();
      lenis?.start?.();
      return;
    }

    if (storyDone) {
      const nextTop = pendingHeroScrollTop.current ?? 0;
      const lenis = (window as Window & {
        lenis?: { scrollTo?: (target: number, options?: { immediate?: boolean; force?: boolean }) => void };
      }).lenis;

      window.scrollTo({ top: nextTop, behavior: "auto" });

      if (lenis?.scrollTo) {
        lenis.scrollTo(nextTop, { immediate: true, force: true });
      }

      pendingHeroScrollTop.current = null;
    }
  }, [storyDone]);

  // On mount, check if page loaded already scrolled past the story (browser restore)
  useEffect(() => {
    if (storyWasDoneOnMount.current) return;
    const storyHeight = 650 * window.innerHeight / 100;
    if (window.scrollY >= storyHeight * 0.85) {
      setLogoLanded(true);
    }
  }, []);

  useEffect(() => {
    if (storyWasDoneOnMount.current) {
      setHeroElementsVisible(true);
      setHeroHoldActive(false);
      return;
    }
    if (!storyDone) {
      setHeroElementsVisible(false);
      setHeroHoldActive(false);
      return;
    }

    const lenis = getLenis();
    const holdAtHeroTop = () => {
      window.scrollTo({ top: 0, behavior: "auto" });
      lenis?.scrollTo?.(0, { immediate: true, force: true });
      lenis?.stop?.();
    };

    holdAtHeroTop();
    setHeroHoldActive(true);

    const revealTimer = window.setTimeout(() => {
      holdAtHeroTop();
      setHeroElementsVisible(true);
    }, 160);

    const releaseTimer = window.setTimeout(() => {
      setHeroHoldActive(false);
      lenis?.start?.();
    }, 3000);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(releaseTimer);
      lenis?.start?.();
    };
  }, [storyDone]);

  useEffect(() => {
    if (!heroHoldActive) return;

    const preventScroll = (event: Event) => {
      event.preventDefault();
    };
    const preventScrollKeys = (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"].includes(event.key)) {
        event.preventDefault();
      }
    };

    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });
    window.addEventListener("keydown", preventScrollKeys);

    return () => {
      window.removeEventListener("wheel", preventScroll);
      window.removeEventListener("touchmove", preventScroll);
      window.removeEventListener("keydown", preventScrollKeys);
    };
  }, [heroHoldActive]);

  useEffect(() => {
    if (heroElementsVisible) {
      setHeadlineRevealing(true);
    } else if (!storyWasDoneOnMount.current) {
      setHeadlineRevealing(false);
    }
  }, [heroElementsVisible]);

  // Filter services - show popular on focus, max 3 relevant when typing
  const serviceSuggestions = searchQuery.trim()
    ? ALL_SERVICES.filter((s) => s.label.toLowerCase().includes(searchQuery.trim().toLowerCase())).slice(0, 3)
    : ALL_SERVICES.slice(0, 3);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const target = e.target as Node;
      if (serviceRef.current && !serviceRef.current.contains(target)) {
        setShowServiceDropdown(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowServiceDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  async function handleDetectLocation() {
    if (detectingLocation) return;
    setDetectingLocation(true);
    if (!navigator.geolocation) {
      setLocation("Fort Collins, CO");
      setZipcode("80524");
      setSelectedLocation(null);
      setDetectingLocation(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&zoom=18&addressdetails=1`,
            { headers: { "Accept-Language": "en" } }
          );
          const data = await res.json();
          const addr = data?.address ?? {};
          const city = addr.city || addr.town || addr.village || addr.county || "Fort Collins";
          const state = addr.state ? `, ${addr.state.replace(/^(.{2}).*/, "$1").toUpperCase()}` : "";
          const postcode = addr.postcode || "80524";
          const label = `${city}${state}`;
          setLocation(label);
          setZipcode(postcode);
          setSelectedLocation({
            label,
            postcode,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        } catch {
          setLocation("Fort Collins, CO");
          setZipcode("80524");
          setSelectedLocation({
            label: "Fort Collins, CO",
            postcode: "80524",
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        }
        setDetectingLocation(false);
      },
      () => {
        setLocation("Fort Collins, CO");
        setZipcode("80524");
        setSelectedLocation(null);
        setDetectingLocation(false);
      },
      { timeout: 5000 }
    );
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    const params = new URLSearchParams();
    if (searchQuery) params.set("q", searchQuery);
    if (location) params.set("location", location);
    if (selectedLocation?.lat != null && selectedLocation?.lng != null) {
      params.set("lat", selectedLocation.lat.toString());
      params.set("lng", selectedLocation.lng.toString());
    }
    // brief animation before navigating
    setTimeout(() => {
      try {
        router.push(`/browse?${params.toString()}`);
      } catch {
        setSearching(false);
      }
    }, 350);
  }

  function handleStoryDone() {
    // Land at the start of the hero so the user doesn't overshoot the blank
    // reveal window before the hero content has a chance to appear.
    pendingHeroScrollTop.current = 0;
    setHeroElementsVisible(false);
    setLogoLanded(true);
    setStoryDone(true);
  }

  // Shared typography (from theme)
  const SECTION_H = "text-[clamp(1.35rem,5.5vw,1.75rem)] sm:text-[32px] md:text-[44px] font-semibold leading-[1.05] tracking-[-0.015em] text-[#1a2332]";
  const heroChromeVisible = logoLanded && heroElementsVisible;
  const heroDropdownPanel =
    "absolute top-[calc(100%+6px)] sm:top-[calc(100%+10px)] z-[60] overflow-hidden rounded-2xl sm:rounded-[24px] border border-[#E6EDF4] bg-white/95 text-left shadow-[0_12px_32px_rgba(26,35,50,0.1)] sm:shadow-[0_18px_44px_rgba(26,35,50,0.12)] backdrop-blur-xl";

  // Step icons for How It Works
  const stepIllustrations = [
    "/how-it-works/browse-portfolios.svg",
    "/how-it-works/pick-your-date.svg",
    "/how-it-works/book-directly.svg",
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF]">
      {/* ─── STORY INTRO - plays once per refresh, then unmounts ─── */}
      {!storyDone && (
        <StoryIntro
          onLogoLanded={setLogoLanded}
          onStoryDone={handleStoryDone}
        />
      )}

      {/* ─── NAVBAR - stays hidden until the hero content begins to appear ─── */}
      <Navbar
        logoVisible={heroChromeVisible}
        heroEntranceActive={storyDone && !storyWasDoneOnMount.current}
      />

      {/* ═══════════════════════════════════════════
          SECTION: HERO
          Clean gradient background with subtle grain texture.
          ═══════════════════════════════════════════ */}
      <section
        id="home-hero"
        className={`relative z-0 h-auto sm:h-screen min-h-0 sm:min-h-[640px] w-full overflow-visible bg-[#FFFFFF] hero-mobile-padding sm:!pt-0 sm:!pb-0 ${storyDone ? "" : "-mt-[100vh]"}`}
      >
        {/* Soft ambient glow */}
        <motion.div
          initial={false}
          animate={{ opacity: heroElementsVisible ? 1 : 0 }}
          transition={{ duration: 1.55, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{ background: "radial-gradient(ellipse 80% 50% at 50% 30%, rgba(214,232,245,0.4) 0%, transparent 100%)" }}
        />
        {/* Desktop: original blob for wider screens */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden hidden sm:block" aria-hidden="true">
          <motion.div
            initial={false}
            animate={{
              opacity: heroElementsVisible ? 1 : 0,
              scale: heroElementsVisible ? 1 : 0.92,
              y: heroElementsVisible ? 0 : -96,
            }}
            transition={{ duration: 1.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute -top-[15%] left-1/2 h-[700px] w-[1000px] -translate-x-1/2 rounded-full bg-[#D6E8F5]/60 blur-[150px]"
          />
        </div>

        {/* Centered content */}
        <div
          style={{ pointerEvents: heroElementsVisible ? "auto" : "none" }}
          className="relative z-10 mx-auto flex h-full max-w-7xl flex-col items-center sm:justify-center px-5 text-center sm:px-8"
        >
          <motion.p
            initial={false}
            animate={{
              opacity: heroElementsVisible ? 1 : 0,
              y: heroElementsVisible ? 0 : 26,
            }}
            transition={{ duration: 1.05, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-[16px] text-[11px] font-semibold uppercase tracking-[3px] text-[#1a2332]/70"
          >
            {location}
          </motion.p>

          <motion.h1
            id="home-hero-headline"
            initial={false}
            animate={{
              opacity: heroElementsVisible ? 1 : 0,
              y: heroElementsVisible ? 0 : 32,
            }}
            transition={{ duration: 1.2, delay: 0.46, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 font-semibold leading-[1.05] tracking-[-0.02em] text-[#1a2332]"
          >
            <span className="block whitespace-nowrap text-[clamp(1.18rem,5.8vw,2rem)] sm:text-[clamp(1.05rem,4.9vw,5.25rem)]">
              <SplitText
                text={HERO_HEADLINE}
                start={headlineRevealing}
                delay={50}
                duration={1.25}
                ease={[0.16, 1, 0.3, 1]}
                from={{ opacity: 0, y: 40 }}
                to={{ opacity: 1, y: 0 }}
              />
            </span>
            <span className="mt-2 block whitespace-nowrap text-[clamp(0.85rem,3.6vw,1.1rem)] sm:text-[clamp(0.95rem,3.8vw,2.1rem)] font-medium tracking-[-0.015em] text-[#1a2332]/55">
              Not the other way around
            </span>
          </motion.h1>

          {/* Search bar - 70/30 split on desktop */}
          <motion.form
            initial={false}
            animate={{
              opacity: heroElementsVisible ? 1 : 0,
              y: heroElementsVisible ? 0 : 24,
            }}
            transition={{ duration: 1.15, delay: 1.24, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleSearch}
            className="mt-6 sm:mt-10 w-full max-w-2xl"
          >
            <div className="relative flex flex-row items-center gap-0 rounded-full border border-gray-200 bg-white p-1 sm:p-1.5 shadow-xl shadow-black/10">
              {/* Service input */}
              <div
                ref={serviceRef}
                className="relative flex-1"
              >
                <label htmlFor="search-service" className="sr-only">What do you need done?</label>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
                <input
                  id="search-service"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setShowServiceDropdown(true); }}
                  onFocus={() => setShowServiceDropdown(true)}
                  role="combobox"
                  aria-expanded={showServiceDropdown}
                  aria-controls="service-list"
                  aria-autocomplete="list"
                  className={`h-9 sm:h-12 w-full rounded-full border border-transparent bg-transparent pl-9 sm:pl-11 pr-2 sm:pr-3 text-[13px] sm:text-[15px] text-[#1a2332] placeholder:text-gray-400 sm:placeholder:text-gray-500 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-100 ${showServiceDropdown
                    ? "border-[#1a2332]/10 bg-white shadow-[0_0_0_3px_rgba(214,232,245,0.3)]"
                    : ""
                    }`}
                  placeholder="What do you need done?"
                />
                <AnimatePresence>
                  {showServiceDropdown && serviceSuggestions.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      id="service-list"
                      role="listbox"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className={`${heroDropdownPanel} left-0 right-0`}
                    >
                      <div className="border-b border-[#E6EDF4] px-5 py-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#1a2332]/35">
                          {searchQuery.trim() ? "Services" : "Popular searches"}
                        </p>
                      </div>
                      <div className="py-1.5">
                        {serviceSuggestions.map((s) => (
                          <button
                            key={s.slug}
                            type="button"
                            role="option"
                            aria-selected={searchQuery === s.label}
                            onClick={() => {
                              setSearchQuery(s.label);
                              setShowServiceDropdown(false);
                            }}
                            className="group flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors hover:bg-[#F6F9FC]"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[15px] font-medium text-[#1a2332]">{s.label}</span>
                              <span className="mt-0.5 block truncate text-sm text-[#6B7280]">{s.group}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Location - icon tap to detect, reveals zipcode */}
              <motion.button
                type="button"
                onClick={handleDetectLocation}
                aria-label={zipcode ? `Location: ${zipcode}` : "Detect location"}
                whileTap={{ scale: 0.88 }}
                animate={detectingLocation ? { rotate: [0, 360] } : { rotate: 0 }}
                transition={detectingLocation ? { duration: 1.2, repeat: Infinity, ease: "linear" } : { duration: 0.3 }}
                className={`relative flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-transparent bg-transparent transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-100 sm:rounded-full min-h-[44px] ${zipcode ? "px-4" : "w-12"
                  }`}
              >
                <Navigation className={`h-[18px] w-[18px] shrink-0 transition-colors ${detectingLocation ? "text-[#1a2332]" : zipcode ? "text-[#1a2332]" : "text-gray-400"}`} aria-hidden="true" />
                {zipcode && !detectingLocation && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden whitespace-nowrap text-[15px] font-medium text-[#1a2332]"
                  >
                    {zipcode}
                  </motion.span>
                )}
              </motion.button>

              {/* Search button - small icon on mobile, FlowButton on sm+ */}
              <button
                type="submit"
                aria-label="Search"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1a2332] text-white transition-all hover:bg-[#2a3442] active:scale-95 sm:hidden"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <div className="hidden sm:block shrink-0">
                <FlowButton text={searching ? "Searching..." : "Search"} />
              </div>
            </div>
          </motion.form>

          <motion.p
            initial={false}
            animate={{
              opacity: heroElementsVisible ? 1 : 0,
              y: heroElementsVisible ? 0 : 20,
            }}
            transition={{ duration: 1.1, delay: 1.4, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 sm:mt-6 max-w-xl text-[11px] sm:text-[13px] md:text-[15px] leading-[1.7] text-[#1a2332]"
          >
            <span className="block font-semibold">Real portfolios. Honest reviews. Transparent prices.</span>
          </motion.p>

          {/* Trust pill - glass style */}
          <motion.div
            initial={false}
            animate={{
              opacity: heroElementsVisible ? 1 : 0,
              y: heroElementsVisible ? 0 : 20,
            }}
            transition={{ duration: 1.05, delay: 1.5, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 sm:mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            {/* Small pill on mobile */}
            <a href="#risk-free" className="inline-flex sm:hidden items-center gap-1.5 rounded-full border border-[#1a2332]/10 px-3 py-1 transition-colors hover:bg-[#1a2332]/[0.03]">
              <Shield className="h-3 w-3 text-[#1D7A4F]" aria-hidden="true" />
              <span className="whitespace-nowrap text-[9px] font-semibold uppercase tracking-[1.5px] text-[#1a2332]/50">Try Risk-Free on first visits</span>
            </a>
            {/* GlassButton on sm+ */}
            <a href="#risk-free" className="hidden sm:inline-block">
              <GlassButton size="sm" contentClassName="flex items-center gap-2 cursor-pointer" tabIndex={-1} aria-label="Try Risk-Free on first visits">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="text-[11px] font-semibold uppercase tracking-[2px]">Try Risk-Free on first visits</span>
              </GlassButton>
            </a>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          SECTION: SERVICES - Infinite scroll carousel
          ═══════════════════════════════════════════ */}
      <section className="pt-10 sm:pt-16 md:pt-24">
        <ScrollReveal className="mx-auto mb-6 max-w-7xl px-4 md:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className={SECTION_H}><span className="lg:hidden">Explore services</span><span className="hidden lg:inline">What you can book on {APP_CONFIG.name}</span></h2>
            </div>
            <Link href="/categories" className="group hidden lg:flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[2px] text-[#1a2332] transition-colors hover:text-[#1a2332]/60">
              View all <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </ScrollReveal>
        <ScrollReveal className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8" delay={0.1}>
          <CategoryCarousel />
        </ScrollReveal>
      </section>

      {/* ═══════════════════════════════════════════
          SECTION: FEATURED PROS
          ═══════════════════════════════════════════ */}
      {featuredWithPhotos.length > 0 && (
        <section className="pt-10 sm:pt-16 md:pt-24">
          <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
            <ScrollReveal className="mb-8">
              <div className="flex items-end justify-between">
                <div>
                  <h2 className={SECTION_H}>People worth booking</h2>
                </div>
                <Link href="/browse" className="group hidden sm:flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[2px] text-[#1a2332] transition-colors hover:text-[#1a2332]/60">
                  View all <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </ScrollReveal>

            {/* Carousel wrapper */}
            <div className="relative group/carousel">
              {/* Right arrow inside carousel */}
              <button
                type="button"
                aria-label="Scroll to more professionals"
                onClick={() => { const el = document.getElementById("pros-scroll"); el?.scrollBy({ left: 260, behavior: "smooth" }); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1a2332] shadow-md ring-1 ring-black/[0.04] backdrop-blur-sm transition-all hover:bg-white focus-visible:ring-2 focus-visible:ring-blue-100 active:scale-90"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <div id="pros-scroll" className="flex gap-4 overflow-x-auto pb-4 scroll-smooth scrollbar-hide" style={{ WebkitOverflowScrolling: "touch" }}>
                {featuredWithPhotos.map((provider, providerIdx) => {
                  const user = provider.users;
                  const photos = (provider.portfolio_photos ?? []).sort((a, b) => a.sort_order - b.sort_order);
                  const spec = provider.provider_specialties?.[0]?.specialty;
                  const specLabel = spec ? SPECIALTY_LABELS[spec] ?? spec : "Professional";
                  const hasBadge = provider.satisfaction_guarantee_active;
                  const isNew = (provider.badges ?? []).some((b) => b.badge_type === "new_verified" && b.status === "active");
                  const previewPhotos = photos.slice(0, 3);

                  // Fake varied background images for visual variety when portfolio photos look similar
                  const fakeBgs = [
                    "https://images.unsplash.com/photo-1562322140-8baeececf3df?w=500&h=700&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=500&h=700&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=500&h=700&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=500&h=700&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=500&h=700&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=500&h=700&fit=crop&q=80",
                  ];
                  const bgImg = photos[0]?.storage_url || fakeBgs[providerIdx % fakeBgs.length];

                  return (
                    <ScrollReveal
                      key={provider.id}
                      className="shrink-0 w-[78vw] max-w-[260px] sm:w-[220px]"
                    >
                      <Link href={`/providers/${provider.slug}`}
                        className="group relative block aspect-[4/5] overflow-hidden rounded-xl shadow-sm transition-all duration-200 hover:shadow-md"
                      >
                        {/* Background work photo */}
                        <div className="absolute inset-0 bg-gray-200">
                          <img
                            src={bgImg}
                            alt=""
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src = fakeBgs[providerIdx % fakeBgs.length];
                            }}
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        </div>
                        <div className="absolute inset-0 bg-black/45" />

                        <div className="relative z-10 flex h-full flex-col justify-between p-4">
                          {/* Top badges */}
                          <div className="flex items-start justify-between">
                            {hasBadge ? (
                              <span className="flex items-center gap-1 rounded-full bg-[#1D7A4F] px-2 py-0.5 text-[9px] font-semibold text-white shadow-sm">
                                <Shield className="h-3 w-3" /> Risk-Free
                              </span>
                            ) : <span />}
                            {provider.avg_rating != null && (
                              <span className="flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {Number(provider.avg_rating).toFixed(1)}
                              </span>
                            )}
                          </div>

                          {/* Bottom - avatar + name + specialty - moves up on hover (sm+ only) */}
                          <div className="flex flex-col items-center text-center transition-transform duration-300 ease-out sm:group-hover:-translate-y-[90px]">
                            <div className="relative h-16 w-16 overflow-hidden rounded-full ring-[3px] ring-white/80 shadow-lg transition-transform duration-300 group-hover:scale-110 mb-2.5">
                              {user.avatar_url ? (
                                <Image src={user.avatar_url} alt="" fill className="object-cover" priority={providerIdx === 0} />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-white text-[18px] font-semibold text-[#1a2332]">
                                  {user.full_name.charAt(0)}
                                </div>
                              )}
                            </div>
                            <p className="text-[15px] font-semibold text-white">
                              {user.full_name}
                            </p>
                            <p className="mt-0.5 text-sm text-white/70">{specLabel}</p>
                            {isNew && (
                              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-semibold text-white/90 backdrop-blur-sm">
                                <Sparkles className="h-2.5 w-2.5" /> New
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Hover peek - hidden on mobile, visible on sm+ hover */}
                        <div className="hidden sm:block absolute inset-x-0 bottom-0 z-20 translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0">
                          <div className="bg-white/95 backdrop-blur-xl rounded-t-2xl px-3 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]">
                            <div className="flex gap-1.5">
                              {previewPhotos.length > 0 ? previewPhotos.map((p, i) => (
                                <div key={i} className="relative h-[56px] flex-1 overflow-hidden rounded-lg bg-gray-100">
                                  <img
                                    src={p.storage_url}
                                    alt=""
                                    loading="lazy"
                                    onError={(event) => {
                                      event.currentTarget.onerror = null;
                                      event.currentTarget.src = fakeBgs[(providerIdx + i + 1) % fakeBgs.length];
                                    }}
                                    className="absolute inset-0 h-full w-full object-cover"
                                  />
                                </div>
                              )) : (
                                /* Fallback preview thumbnails */
                                [0, 1, 2].map((i) => (
                                  <div key={i} className="relative h-[56px] flex-1 overflow-hidden rounded-lg bg-gray-100">
                                    <img src={fakeBgs[(providerIdx + i + 1) % fakeBgs.length]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      </Link>
                    </ScrollReveal>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SECTION: HOW IT WORKS
          Vertical timeline with icon circles, no photo cards.
          ═══════════════════════════════════════════ */}
      <section id="how-it-works" className="relative pt-10 sm:pt-16 md:pt-24 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
          <ScrollReveal className="mb-8 sm:mb-14 md:mb-20">
            <h2 className={SECTION_H}>How it works</h2>
          </ScrollReveal>

          {/* Vertical scroll timeline */}
          <div className="relative">
            {/* Progress line - left edge */}
            <div className="absolute left-[19px] top-0 bottom-0 w-px bg-gray-200 min-[540px]:left-1/2 min-[540px]:-translate-x-px" />

            {[
              {
                num: "01",
                label: "Discover",
                title: "Browse portfolios",
                desc: "See real work photos, honest reviews, and transparent pricing — all before you commit to anything.",
              },
              {
                num: "02",
                label: "Schedule",
                title: "Pick your date",
                desc: "Choose a day that works for you. Prices are shown upfront for every date — no surprises at the appointment.",
              },
              {
                num: "03",
                label: "Confirm",
                title: "Book directly",
                desc: "Your professional confirms within 24 hours. You pay them directly at the appointment — we never take a cut.",
              },
            ].map((step, idx) => {
              const illustration = stepIllustrations[idx];
              return (
                <ScrollReveal
                  key={step.num}
                  delay={idx * 0.1}
                  className={`relative mb-16 last:mb-0 flex flex-col min-[540px]:flex-row min-[540px]:items-center min-[540px]:gap-8 lg:gap-16 ${idx % 2 === 0 ? "min-[540px]:flex-row" : "min-[540px]:flex-row-reverse"
                    }`}
                >
                  {/* Dot on the line */}
                  <div className="absolute left-[11px] top-1 z-10 min-[540px]:left-1/2 min-[540px]:-translate-x-1/2">
                    <div className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#1a2332] ring-4 ring-[#FFFFFF]">
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    </div>
                  </div>

                  {/* Content side */}
                  <div className={`flex-1 pl-12 min-[540px]:pl-0 ${idx % 2 === 0 ? "min-[540px]:text-right min-[540px]:pr-8 lg:pr-16" : "min-[540px]:pl-8 lg:pl-16"}`}>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/30">Step {step.num}</span>
                    <h3
                      className="mt-2 text-[22px] min-[540px]:text-[26px] font-semibold leading-tight tracking-tight text-[#1a2332]"
                                         >
                      {step.title}
                    </h3>
                    <p className={`mt-1 text-[14px] leading-[1.7] text-[#6B7280] max-w-md ${idx % 2 === 0 ? "min-[540px]:ml-auto" : ""}`}>
                      {step.desc}
                    </p>
                  </div>

                  {/* Illustration side */}
                  <div className={`mt-5 flex-1 pl-12 min-[540px]:mt-0 min-[540px]:pl-0 ${idx % 2 === 0 ? "min-[540px]:flex min-[540px]:justify-start" : "min-[540px]:flex min-[540px]:justify-end"}`}>
                    <div className="h-48 w-48 lg:h-60 lg:w-60">
                      <img src={illustration} alt={step.title} className="h-full w-full object-contain" />
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          SECTION: RISK-FREE
          ═══════════════════════════════════════════ */}
      <section id="risk-free" className="pt-10 sm:pt-16 md:pt-24">
        <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
          <ScrollReveal className="overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center lg:gap-6 p-5 sm:p-8 lg:p-12">
              {/* Left: icon + title + description */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 lg:gap-4">
                  <div className="flex h-10 w-10 lg:h-12 lg:w-12 shrink-0 items-center justify-center rounded-xl lg:rounded-2xl bg-[#1D7A4F]/10">
                    <Shield className="h-5 w-5 lg:h-6 lg:w-6 text-[#1D7A4F]" />
                  </div>
                  <h2 className="text-[18px] lg:text-[24px] font-semibold text-[#1a2332]">
                    Try Risk-Free
                  </h2>
                </div>
                <p className="mt-3 text-sm lg:text-[15px] leading-[1.7] text-[#6B7280]">
                  <span className="sm:hidden">First visit backed by a guarantee.</span>
                  <span className="hidden sm:inline">Some pros on {APP_CONFIG.name} offer a guarantee on your first visit.</span>
                </p>
                <p className="mt-1 text-sm lg:text-[15px] leading-[1.7] text-[#6B7280]">
                  Not happy with the result? You pay what you think is fair — no questions asked.
                </p>
              </div>
              {/* Right on lg+, bottom on mobile/tablet */}
              <Link href="/browse?badge=satisfaction_guarantee"
                className="mt-4 lg:mt-0 shrink-0 self-start lg:self-auto inline-flex h-11 items-center gap-2 rounded-full border border-[#1D7A4F]/30 bg-white px-6 text-[11px] font-semibold uppercase tracking-[2px] text-[#1D7A4F] transition-all hover:bg-[#1D7A4F]/5 min-h-[44px]"
                >
                Find guaranteed pros <ChevronRight className="h-3 w-3 lg:h-4 lg:w-4" aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          SECTION: JOIN CTA
          Pilot copy for professionals.
          ═══════════════════════════════════════════ */}
      <section id="why-join" className="relative pt-10 pb-12 sm:pt-16 sm:pb-20 md:pt-24 md:pb-28 overflow-hidden">

        <ScrollReveal className="relative overflow-hidden">
          <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-5 py-16 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-8 sm:py-20 lg:py-24">
            <div className="flex-1 min-w-0">
              <span className="mb-4 inline-block rounded-full bg-[#1a2332]/[0.06] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/50">
                For professionals
              </span>
              <h2
                className="text-[clamp(1.5rem,7vw,1.85rem)] sm:text-[28px] md:text-[36px] lg:text-[44px] font-semibold leading-[1.1] text-[#1a2332]"
                             >
                Your <WordShuffle words={["skill", "name", "clients"]} />
              </h2>
              <p
                className="mt-4 text-sm leading-[1.7] text-[#6B7280] lg:text-[15px] lg:max-w-md"
                             >
                <span className="block">List for free during our pilot. Set your own prices.</span>
                <span className="block mt-1 lg:whitespace-nowrap">Get discovered by customers who see your real work before they book.</span>
              </p>
            </div>

            <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:shrink-0 sm:items-end">
              <Link
                href="/join"
                className="flex h-11 sm:h-12 items-center justify-center gap-2 rounded-full bg-[#1a2332] px-6 sm:px-7 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-[#2a3442] hover:shadow-md active:scale-[0.98] whitespace-nowrap"
              >
                Join {APP_CONFIG.name}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/#how-it-works"
                className="flex h-11 sm:h-12 items-center justify-center gap-2 rounded-full border border-[#1a2332]/15 px-6 sm:px-7 text-[13px] font-medium text-[#1a2332]/70 transition-all hover:bg-[#1a2332]/[0.04] hover:text-[#1a2332] active:scale-[0.98] whitespace-nowrap"
              >
                See how it works
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>

      <Footer />
    </div>
  );
}

function WordShuffle({ words }: { words: string[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % words.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [words.length]);

  const longest = words.reduce((a, b) => (a.length > b.length ? a : b), "");

  return (
    <span className="relative inline-block overflow-hidden" style={{ height: "1.2em", verticalAlign: "bottom" }}>
      <span className="invisible" aria-hidden="true">{longest}</span>
      <AnimatePresence mode="wait">
        <motion.span
          key={words[index]}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.25, 1, 0.5, 1] }}
          className="absolute left-0 top-0 w-full text-[#1B6CA8]"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

