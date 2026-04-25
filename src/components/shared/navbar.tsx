"use client";

import Link from "next/link";
import { APP_CONFIG } from "@/config/app";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ChevronDown, ChevronRight, User } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { CATEGORY_GROUPS } from "@/config/categories";
import { EASE_DEFAULT, DURATION_FAST, DURATION_DEFAULT } from "@/lib/theme";

interface NavbarProps {
  logoVisible?: boolean;
  heroEntranceActive?: boolean;
}

type ViewerRole = "customer" | "provider" | "admin" | null;

export default function Navbar({ logoVisible = true, heroEntranceActive = false }: NavbarProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const headerRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [proDropdownOpen, setProDropdownOpen] = useState(false);
  const [exploreDropdownOpen, setExploreDropdownOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const proDropdownRef = useRef<HTMLDivElement>(null);
  const exploreDropdownRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);
  const introRevealDoneRef = useRef(false);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [introAnimating, setIntroAnimating] = useState(false);
  const [authResolved, setAuthResolved] = useState(false);
  const [userRole, setUserRole] = useState<ViewerRole>(null);
  const [viewerName, setViewerName] = useState("Account");
  const [, setProviderSlug] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();

    async function loadProfile(nextUser: SupabaseUser | null) {
      setUser(nextUser);

      if (!nextUser) {
        setUserRole(null);
        setViewerName("Account");
        setProviderSlug(null);
        setAuthResolved(true);
        return;
      }

      const fallbackName =
        ((nextUser.user_metadata?.full_name as string | undefined) ?? "").trim() ||
        nextUser.email?.split("@")[0] ||
        "Account";

      setViewerName(fallbackName);

      // Read the viewer's role from the server (see src/app/api/me/route.ts)
      // instead of doing a direct `users` table query on the browser client.
      // The browser client can silently return null under RLS timing races,
      // which used to drop providers into the customer dashboard after hitting
      // the account chip.
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        if (!res.ok) throw new Error(`/api/me returned ${res.status}`);
        const data = (await res.json()) as {
          role: ViewerRole;
          fullName: string | null;
          providerSlug: string | null;
        };

        setUserRole(data.role);
        setViewerName((data.fullName ?? "").trim() || fallbackName);
        setProviderSlug(data.providerSlug);
      } catch (err) {
        console.error("navbar: failed to resolve viewer role", err);
        setUserRole(null);
        setProviderSlug(null);
        setViewerName(fallbackName);
      } finally {
        setAuthResolved(true);
      }
    }

    void supabase.auth.getUser().then(({ data }) => loadProfile(data.user));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthResolved(false);
      void loadProfile(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const handler = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY.current;
      let nextHidden = hidden;

      if (y <= 80) {
        nextHidden = false;
      } else if (delta > 5) {
        nextHidden = true;
      } else if (delta < -5) {
        nextHidden = false;
      }

      if (!isHome) {
        setHidden(nextHidden);
        setScrolled(y > 20);
        lastScrollY.current = y;
        return;
      }

      const headerHeight = headerRef.current?.offsetHeight ?? 88;
      const hero = document.getElementById("home-hero");
      const headline = document.getElementById("home-hero-headline");

      if (!hero) {
        setHidden(nextHidden);
        setScrolled(y > 24);
        lastScrollY.current = y;
        return;
      }

      const heroBottom = hero.getBoundingClientRect().bottom;
      const heroStillActive = heroBottom > headerHeight;
      const headlineTop = headline?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
      const headlineOverlap = heroStillActive && headlineTop <= headerHeight + 20;
      const scrollingUp = delta < 0;
      const returningThroughHero = heroStillActive && scrollingUp && y > 24;

      if (headlineOverlap && !scrollingUp) {
        nextHidden = true;
      }

      setHidden(nextHidden);
      setScrolled(!heroStillActive || returningThroughHero);
      lastScrollY.current = y;
    };

    window.addEventListener("scroll", handler, { passive: true });
    window.addEventListener("resize", handler);
    handler();

    return () => {
      window.removeEventListener("scroll", handler);
      window.removeEventListener("resize", handler);
    };
  }, [hidden, isHome]);

  useEffect(() => {
    if (!isHome || !heroEntranceActive || !logoVisible || introRevealDoneRef.current) return;

    setIntroAnimating(true);
    const timer = window.setTimeout(() => {
      introRevealDoneRef.current = true;
      setIntroAnimating(false);
    }, 1550);

    return () => window.clearTimeout(timer);
  }, [heroEntranceActive, isHome, logoVisible]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setMobileOpen(false);
      setProDropdownOpen(false);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!proDropdownOpen) return;
    const onClick = (e: MouseEvent) => {
      if (proDropdownRef.current && !proDropdownRef.current.contains(e.target as Node)) {
        setProDropdownOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setProDropdownOpen(false);
    document.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [proDropdownOpen]);

  useEffect(() => {
    if (!exploreDropdownOpen) return;
    const onClick = (e: MouseEvent) => {
      if (exploreDropdownRef.current && !exploreDropdownRef.current.contains(e.target as Node)) {
        setExploreDropdownOpen(false);
        setExpandedGroup(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExploreDropdownOpen(false);
        setExpandedGroup(null);
      }
    };
    document.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [exploreDropdownOpen]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [accountMenuOpen]);

  const isProvider = userRole === "provider";
  const isAdmin = userRole === "admin";
  const accountHref = isAdmin
    ? "/admin/approvals"
    : isProvider
      ? "/dashboard"
      : "/account";
  const firstName = viewerName.split(" ")[0] || "Account";

  const onDarkHero = isHome && !scrolled;
  const logoColor = "text-[#1a2332]";
  const headerTransition = introAnimating
    ? { duration: 1.35, ease: EASE_DEFAULT }
    : { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as const };
  const logoTransition = introAnimating
    ? { duration: 1.15, delay: 0.18, ease: EASE_DEFAULT }
    : { duration: DURATION_DEFAULT, ease: [0.25, 0.1, 0.25, 1] as const };

  const isFixedMode = isHome;
  const headerVisible = isFixedMode ? logoVisible && !hidden : true;

  const mobileNavLinks = [
    { href: "/categories", label: "Explore services" },
    { href: isHome ? "#how-it-works" : "/#how-it-works", label: "How it works" },
    { href: "/join", label: "Join as a pro" },
  ];

  return (
    <motion.header
      ref={headerRef}
      initial={false}
      animate={{
        opacity: headerVisible ? 1 : 0,
        y: isFixedMode && !logoVisible ? -80 : hidden ? -80 : 0,
      }}
      transition={headerTransition}
      style={isFixedMode ? { pointerEvents: headerVisible ? "auto" : "none" } : undefined}
      className={`${isFixedMode ? "fixed inset-x-0 top-0" : "sticky top-0"} z-40 transition-[background-color,backdrop-filter] duration-700 ease-out ${
        scrolled
          ? "bg-[#FFFFFF]/80 backdrop-blur-2xl backdrop-saturate-[1.2]"
          : isHome
            ? "bg-transparent"
            : "bg-[#FFFFFF]"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 md:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-8">
        <motion.div
          initial={false}
          animate={{ opacity: logoVisible ? 1 : 0, scale: logoVisible ? 1 : 0.9 }}
          transition={logoTransition}
          className="justify-self-start"
        >
          <Link
            href="/"
            className={`flex min-h-[44px] items-center text-[22px] font-semibold tracking-[0.02em] transition-colors duration-200 ${logoColor}`}
          >
            {APP_CONFIG.name}
          </Link>
        </motion.div>

        <nav aria-label="Main navigation" className="hidden items-center gap-10 justify-self-center lg:flex">
          {isProvider ? (
            <>
              <NavLink href="/dashboard/bookings" active={pathname.startsWith("/dashboard/bookings")} onDarkHero={onDarkHero}>
                My bookings
              </NavLink>
              <NavLink href="/dashboard/profile" active={pathname.startsWith("/dashboard/profile")} onDarkHero={onDarkHero}>
                My profile
              </NavLink>
              <NavLink href="/dashboard" active={pathname === "/dashboard"} onDarkHero={onDarkHero}>
                Earnings
              </NavLink>
            </>
          ) : (
            <>
              <div ref={exploreDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => { setExploreDropdownOpen((v) => !v); setExpandedGroup(null); }}
                  aria-haspopup="menu"
                  aria-expanded={exploreDropdownOpen}
                  className={`group relative flex items-center gap-1 py-1 text-[11px] font-semibold uppercase tracking-[2.5px] transition-colors duration-200 ${
                    onDarkHero
                      ? "text-[#1a2332]/75 hover:text-[#1a2332]"
                      : "text-gray-700 hover:text-[#1a2332]"
                  }`}
                >
                  Explore services
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${exploreDropdownOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="absolute -bottom-0.5 left-0 h-[1.5px] w-full origin-left scale-x-0 rounded-full bg-[#1a2332]/30 transition-transform duration-200 group-hover:scale-x-100" />
                </button>

                <AnimatePresence>
                  {exploreDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.98 }}
                    transition={{ duration: DURATION_FAST, ease: EASE_DEFAULT }}
                    role="menu"
                      className="absolute left-0 top-full mt-4 w-[300px] overflow-hidden rounded-b-[22px] bg-white/86 p-2 shadow-[0_16px_36px_rgba(26,35,50,0.08)] backdrop-blur-2xl"
                    >
                      {CATEGORY_GROUPS.map((group) => {
                        const isExpanded = expandedGroup === group.slug;
                        const GroupIcon = group.icon;
                        return (
                          <div key={group.slug}>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => setExpandedGroup(isExpanded ? null : group.slug)}
                              className="flex w-full items-center gap-3 rounded-none px-4 py-3 text-left transition-colors duration-150 hover:bg-[#1a2332]/[0.04]"
                            >
                              <GroupIcon className="h-4 w-4 shrink-0 text-[#1a2332]/40" />
                              <span className="flex-1 text-[14px] font-medium text-[#1a2332]/88">{group.name}</span>
                              <ChevronRight
                                className={`h-3.5 w-3.5 text-[#1a2332]/26 transition-transform duration-200 ${isExpanded ? "rotate-90" : ""}`}
                              />
                            </button>
                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: DURATION_FAST, ease: EASE_DEFAULT }}
                                  className="overflow-hidden"
                                >
                                  <div className="ml-7 py-1 pl-4">
                                    {group.categories.map((cat) => (
                                      <Link
                                        key={cat.slug}
                                        href={`/browse?q=${cat.slug}`}
                                        role="menuitem"
                                        onClick={() => { setExploreDropdownOpen(false); setExpandedGroup(null); }}
                                        className="flex items-center gap-2 rounded-none px-3 py-2 text-[13px] text-[#1a2332]/68 transition-colors duration-150 hover:bg-[#1a2332]/[0.04] hover:text-[#1a2332]"
                                      >
                                        <span className="flex-1">{cat.label}</span>
                                      </Link>
                                    ))}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}

                      <div className="mt-1 border-t border-[#1a2332]/10 pt-1">
                        <Link
                          href="/categories"
                          role="menuitem"
                          onClick={() => { setExploreDropdownOpen(false); setExpandedGroup(null); }}
                          className="flex items-center gap-2 rounded-none px-4 py-3 text-[13px] font-medium text-[#1a2332]/68 transition-colors duration-150 hover:bg-[#1a2332]/[0.04] hover:text-[#1a2332]"
                        >
                          View all categories
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <NavLink href={isHome ? "#how-it-works" : "/#how-it-works"} active={false} onDarkHero={onDarkHero}>
                How it works
              </NavLink>

              {!isProvider && !isAdmin && (
                <NavLink href="/join" active={pathname === "/join"} onDarkHero={onDarkHero}>
                  Join as a pro
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="flex items-center gap-3 justify-self-end">
          {user && authResolved ? (
            isProvider ? (
              // Providers need to pick between their professional dashboard
              // and the customer-facing /account view, so the avatar chip
              // opens a small menu with both destinations.
              <div className="relative hidden lg:block" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-full bg-[#1a2332] px-5 py-2 text-[11px] font-semibold uppercase tracking-[2px] text-white shadow-sm shadow-black/[0.08] transition-all duration-200 hover:bg-[#2a3442] hover:shadow-md hover:shadow-black/[0.12] active:scale-[0.98]"
                >
                  <User className="h-4 w-4" />
                  <span>{firstName}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${accountMenuOpen ? "rotate-180" : ""}`} />
                </button>

                <AnimatePresence>
                  {accountMenuOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.15, ease: [0.25, 1, 0.5, 1] }}
                      className="absolute right-0 top-[calc(100%+0.5rem)] w-60 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md"
                    >
                      <Link
                        href="/dashboard"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-[13px] text-[#1a2332] transition-colors hover:bg-[#FAFAFA]"
                      >
                        Professional dashboard
                        <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />
                      </Link>
                      <Link
                        href="/account"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-[13px] text-[#1a2332] transition-colors hover:bg-[#FAFAFA]"
                      >
                        Customer dashboard
                        <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              // Admins and customers have a single destination, so their
              // chip is a plain Link that navigates on click.
              <Link
                href={accountHref}
                className="hidden lg:flex min-h-[44px] items-center gap-2.5 rounded-full bg-[#1a2332] px-5 py-2 text-[11px] font-semibold uppercase tracking-[2px] text-white shadow-sm shadow-black/[0.08] transition-all duration-200 hover:bg-[#2a3442] hover:shadow-md hover:shadow-black/[0.12] active:scale-[0.98]"
              >
                <User className="h-4 w-4" />
                <span>{firstName}</span>
              </Link>
            )
          ) : authResolved ? (
            <Link
              href="/login"
              className={`hidden h-11 items-center rounded-full px-6 text-[11px] font-semibold uppercase tracking-[2px] transition-all duration-200 lg:inline-flex ${
                onDarkHero
                  ? "border border-[#1a2332]/25 bg-transparent text-[#1a2332] shadow-sm shadow-black/[0.03] hover:border-[#1a2332]/35 hover:bg-[#1a2332]/[0.06] hover:shadow-md hover:shadow-black/[0.06]"
                  : "bg-[#1a2332] text-white shadow-sm shadow-black/[0.08] hover:bg-[#2a3442] hover:shadow-md hover:shadow-black/[0.12]"
              } active:scale-[0.98] active:shadow-sm`}
            >
              Sign in
            </Link>
          ) : (
            <div className="hidden h-11 w-[92px] lg:block" aria-hidden="true" />
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200 lg:hidden ${
              onDarkHero ? "text-[#1a2332] hover:bg-[#1a2332]/[0.06]" : "text-gray-800 hover:bg-gray-100"
            }`}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
              aria-hidden="true"
            />
            <motion.div
              key="panel"
              id="mobile-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, y: -20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.98 }}
              transition={{ duration: DURATION_DEFAULT, ease: EASE_DEFAULT }}
              className="fixed inset-x-0 top-0 z-50 rounded-b-2xl bg-[#FFFFFF] px-4 pb-8 pt-3 shadow-md shadow-black/[0.08] lg:hidden"
            >
              <div className="flex items-center justify-between pb-5">
                <span className="text-[20px] font-semibold tracking-[0.02em] text-[#1a2332]">{APP_CONFIG.name}</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-800 transition-colors duration-150 hover:bg-gray-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex flex-col gap-1">
                {mobileNavLinks.map((item, i) => (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: 0.06 + i * 0.04, ease: EASE_DEFAULT }}
                  >
                    <Link
                      href={item.href}
                      className={`flex min-h-[48px] items-center rounded-xl px-4 text-[15px] font-medium transition-colors duration-150 ${
                        pathname === item.href ? "bg-gray-100 text-gray-900" : "text-gray-800 hover:bg-gray-100"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </motion.div>
                ))}
              </div>
              <div className="mt-4 border-t border-gray-100 pt-4">
                {user && authResolved ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.2, ease: EASE_DEFAULT }}
                    className="space-y-2"
                  >
                    {isProvider ? (
                      // Providers pick between their two dashboards.
                      <div className="flex flex-col gap-2">
                        <Link
                          href="/dashboard"
                          onClick={() => setMobileOpen(false)}
                          className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl bg-[#1a2332] px-4 text-[15px] font-semibold text-white transition-all hover:bg-[#2a3442] active:scale-[0.98]"
                        >
                          <span className="flex items-center gap-3">
                            <User className="h-4 w-4 text-white/60" />
                            Professional dashboard
                          </span>
                          <ChevronRight className="h-4 w-4 text-white/40" />
                        </Link>
                        <Link
                          href="/account"
                          onClick={() => setMobileOpen(false)}
                          className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl border border-[#1a2332]/15 px-4 text-[15px] font-medium text-[#1a2332] transition-all hover:bg-gray-50 active:scale-[0.98]"
                        >
                          Customer dashboard
                          <ChevronRight className="h-4 w-4 text-[#9CA3AF]" />
                        </Link>
                      </div>
                    ) : (
                      <Link
                        href={accountHref}
                        onClick={() => setMobileOpen(false)}
                        className="group flex min-h-[48px] items-center gap-3 rounded-xl bg-[#1a2332] px-4 text-[15px] font-semibold text-white transition-all hover:bg-[#2a3442] active:scale-[0.98]"
                      >
                        <User className="h-4 w-4 text-white/60" />
                        <span className="flex-1">{firstName}</span>
                        <ChevronRight className="h-4 w-4 text-white/40" />
                      </Link>
                    )}
                  </motion.div>
                ) : !authResolved ? null : (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.2, ease: EASE_DEFAULT }}
                    className="flex gap-2"
                  >
                    <Link href="/login" className="flex flex-1 min-h-[48px] items-center justify-center rounded-xl bg-[#1a2332] text-[15px] font-semibold text-white transition-all hover:bg-[#2a3442] active:scale-[0.98]">
                      Sign in
                    </Link>
                    <Link href="/signup" className="flex flex-1 min-h-[48px] items-center justify-center rounded-xl border border-[#1a2332]/15 text-[15px] font-medium text-[#1a2332] transition-all hover:bg-gray-50 active:scale-[0.98]">
                      Sign up
                    </Link>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

function NavLink({
  href,
  active,
  onDarkHero,
  children,
}: {
  href: string;
  active: boolean;
  onDarkHero: boolean;
  children: React.ReactNode;
}) {
  const baseColor = onDarkHero
    ? "text-[#1a2332]/75 hover:text-[#1a2332]"
    : "text-gray-700 hover:text-[#1a2332]";
  const activeColor = "text-[#1a2332]";

  return (
    <Link
      href={href}
      className={`group relative py-1 text-[11px] font-semibold uppercase tracking-[2.5px] transition-colors duration-200 ${
        active ? activeColor : baseColor
      }`}
    >
      {children}
      <span
        className={`absolute -bottom-0.5 left-0 h-[1.5px] w-full origin-left rounded-full bg-[#1a2332]/30 transition-transform duration-200 ${
          active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
        }`}
      />
    </Link>
  );
}
