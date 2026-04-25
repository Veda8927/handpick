"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { APP_CONFIG } from "@/config/app";
import type { ProviderStatus } from "@/lib/types/database";
import {
  Home,
  Inbox,
  Menu,
  Clock,
  MoreHorizontal,
  User,
  Star,
  DollarSign,
  LogOut,
  HelpCircle,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { signOut } from "@/app/(auth)/actions";

interface DashboardShellProps {
  children: React.ReactNode;
  providerStatus: ProviderStatus | null;
}

// Five items in the phone bottom nav, always. Setup state no longer swaps
// the shell — Home contains the setup checklist when needed. This kills
// the silent mode switch called out in the IA migration spec.
const PHONE_NAV = [
  { href: "/dashboard", label: "Home", icon: Home, match: "exact" as const },
  { href: "/dashboard/bookings", label: "Bookings", icon: Inbox, match: "prefix" as const },
  { href: "/dashboard/services", label: "Services", icon: Menu, match: "prefix" as const },
  { href: "/dashboard/availability", label: "Hours", icon: Clock, match: "prefix" as const },
  { href: "/dashboard/more", label: "More", icon: MoreHorizontal, match: "prefix" as const },
];

// Tablet/laptop sidebar shows more items since it has the room.
const DESKTOP_NAV = [
  { href: "/dashboard", label: "Home", icon: Home, match: "exact" as const },
  { href: "/dashboard/bookings", label: "Bookings", icon: Inbox, match: "prefix" as const },
  { href: "/dashboard/services", label: "Services", icon: Menu, match: "prefix" as const },
  { href: "/dashboard/availability", label: "Availability", icon: Clock, match: "prefix" as const },
  { href: "/dashboard/profile", label: "Profile", icon: User, match: "prefix" as const },
  { href: "/dashboard/reviews", label: "Reviews", icon: Star, match: "prefix" as const },
  { href: "/dashboard/earnings", label: "Earnings", icon: DollarSign, match: "prefix" as const },
];

const GUIDE_STORAGE_KEY = "handpick-provider-guide-v2";

const GUIDE_STEPS = [
  {
    href: "/dashboard",
    title: "Start with today",
    ctaLabel: "Open Home",
    description:
      "Home is your quick read on bookings, profile tasks, and anything that needs attention.",
  },
  {
    href: "/dashboard/bookings",
    title: "Run bookings",
    ctaLabel: "Open Bookings",
    description:
      "Use Bookings to accept requests, keep appointments current, and avoid leaving clients waiting.",
  },
  {
    href: "/dashboard/services",
    title: "Keep your menu simple",
    ctaLabel: "Open Services",
    description:
      "Services should answer three things fast: what it is, how long it takes, and what it costs.",
  },
  {
    href: "/dashboard/availability",
    title: "Protect your calendar",
    ctaLabel: "Open Availability",
    description:
      "Availability controls when clients can book. Update it whenever your real schedule changes.",
  },
  {
    href: "/dashboard/profile",
    title: "Polish when ready",
    ctaLabel: "Open Profile",
    description:
      "After approval, add optional profile details, photos, and client-facing notes at your own pace.",
  },
] as const;

export default function DashboardShell({
  children,
  providerStatus,
}: DashboardShellProps) {
  const pathname = usePathname();
  const isSetup = providerStatus === "draft" || providerStatus === "needs_revision";
  const introEnabled = providerStatus === "approved";
  const [introOpen, setIntroOpen] = useState(false);
  const [introStep, setIntroStep] = useState(0);

  useEffect(() => {
    if (!introEnabled) return;
    if (window.localStorage.getItem(GUIDE_STORAGE_KEY) === "done") return;
    setIntroStep(0);
    setIntroOpen(true);
  }, [introEnabled]);

  function isActive(href: string, match: "exact" | "prefix") {
    if (match === "exact") return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  }

  const statusLabel = isSetup
    ? "Getting started"
    : providerStatus === "pending"
      ? "In review"
      : providerStatus === "suspended"
        ? "Suspended"
        : "Professional";

  return (
    <div className="min-h-screen bg-gray-50">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[240px] flex-col border-r border-gray-100 bg-white md:flex">
        <div className="px-5 py-5">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="text-lg font-semibold tracking-[-0.01em] text-gray-900 transition-colors group-hover:text-gray-900/70">
              {APP_CONFIG.name}
            </span>
          </Link>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
            {statusLabel}
          </p>
        </div>

        <nav className="mt-2 flex-1 space-y-0.5 px-3">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.match);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-200 ${
                  active
                    ? "bg-gray-50 font-medium text-gray-900"
                    : "text-gray-400 hover:bg-gray-50/60 hover:text-gray-500"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active"
                    className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gray-900"
                    transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
                  />
                )}
                <Icon
                  className={`h-[18px] w-[18px] ${active ? "text-gray-900/50" : "text-gray-900/20"}`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-gray-100 px-3 py-3">
          {introEnabled && (
            <button
              type="button"
              onClick={() => {
                setIntroStep(getGuideStepForPath(pathname));
                setIntroOpen(true);
              }}
              className="mb-1 flex w-full min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm text-gray-400 transition-colors duration-200 hover:bg-gray-50/60 hover:text-gray-600"
            >
              <HelpCircle className="h-[18px] w-[18px] text-gray-900/20" />
              Guide
            </button>
          )}
          <form action={signOut}>
            <button
              type="submit"
              className="flex w-full min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm text-gray-400 transition-colors duration-200 hover:bg-gray-50/60 hover:text-gray-500"
            >
              <LogOut className="h-[18px] w-[18px] text-gray-900/20" />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <main className="pb-28 md:pl-[240px] md:pb-0">
        <div className="mx-auto max-w-5xl px-4 py-6 md:px-6 lg:px-8 md:py-8">
          {children}
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-100 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="grid grid-cols-5">
          {PHONE_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.match);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors duration-200 ${
                  active ? "text-gray-900" : "text-gray-400"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-tab-active"
                    className="absolute -top-1.5 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-gray-900"
                    transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
                  />
                )}
                <Icon className={`h-[20px] w-[20px] ${active ? "stroke-[2.5]" : ""}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {introEnabled && (
        <button
          type="button"
          onClick={() => {
            setIntroStep(getGuideStepForPath(pathname));
            setIntroOpen(true);
          }}
          className="fixed bottom-[72px] right-4 z-30 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-900 shadow-sm md:hidden"
        >
          <HelpCircle className="h-4 w-4" />
          Help
        </button>
      )}

      {introEnabled && introOpen && (
        <ProviderGuideOverlay
          stepIndex={introStep}
          onClose={() => {
            window.localStorage.setItem(GUIDE_STORAGE_KEY, "done");
            setIntroOpen(false);
          }}
          onBack={() => {
            setIntroStep(Math.max(0, introStep - 1));
          }}
          onNext={() => {
            const next = introStep + 1;
            if (next >= GUIDE_STEPS.length) {
              window.localStorage.setItem(GUIDE_STORAGE_KEY, "done");
              setIntroOpen(false);
              return;
            }
            setIntroStep(next);
          }}
        />
      )}
    </div>
  );
}

function getGuideStepForPath(pathname: string) {
  const exact = GUIDE_STEPS.findIndex((step) => pathname === step.href);
  if (exact !== -1) return exact;
  const nested = GUIDE_STEPS.findIndex(
    (step) => step.href !== "/dashboard" && pathname.startsWith(`${step.href}/`)
  );
  return nested === -1 ? 0 : nested;
}

function ProviderGuideOverlay({
  stepIndex,
  onClose,
  onBack,
  onNext,
}: {
  stepIndex: number;
  onClose: () => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const step = GUIDE_STEPS[stepIndex];
  const isLast = stepIndex === GUIDE_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-gray-900/30 p-4 sm:items-center sm:justify-center">
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Guide {stepIndex + 1} of {GUIDE_STEPS.length}
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-[-0.01em] text-gray-900">
              {step.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-gray-400 hover:bg-gray-50 hover:text-gray-900"
            aria-label="Close guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-6 text-gray-600">{step.description}</p>

        <Link
          href={step.href}
          onClick={onClose}
          className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
        >
          {step.ctaLabel}
        </Link>

        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-gray-900 transition-all duration-200"
            style={{ width: `${((stepIndex + 1) / GUIDE_STEPS.length) * 100}%` }}
          />
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-900"
          >
            Skip guide
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBack}
              disabled={stepIndex === 0}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Back
            </button>
            <button
              type="button"
              onClick={onNext}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-gray-900 px-4 text-sm font-semibold text-white hover:bg-gray-800"
            >
              {isLast ? "Done" : "Next"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
