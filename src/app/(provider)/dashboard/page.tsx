import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  AlertCircle,
  DollarSign,
  Clock,
  ListPlus,
  ImagePlus,
  Share2,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { getProviderHomePath } from "@/lib/provider-flow";

// Home (the "Today" page).
//
// This page has ONE shape across all provider statuses. Content adapts
// but the shell doesn't mutate. Setup providers see the same layout as
// live providers — they just get a setup callout where the welcome card
// would otherwise sit.
//
// Layout, top to bottom:
//   1. Hero card (setup callout OR today's bookings snapshot)
//   2. Earnings card — always present, leads with the 0% commission story
//   3. Bookings needing attention (live only)
//   4. Quick actions chip row

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();

  const { data: provider } = await adminDb
    .from("providers")
    .select(
      "id, status, bio, salon_address_full, avg_rating, users(full_name)",
    )
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");

  const firstName =
    (provider.users as unknown as { full_name: string } | null)?.full_name?.split(" ")[0] ??
    "there";

  const isSetup = provider.status === "draft" || provider.status === "needs_revision";
  const isReview = provider.status === "pending";
  const isSuspended = provider.status === "suspended";
  const isLive = provider.status === "approved";

  if (isSetup) redirect(getProviderHomePath(provider.status));

  // Week window for earnings (Monday-based week).
  const now = new Date();
  const weekStart = new Date(now);
  const day = weekStart.getDay();
  const diff = (day + 6) % 7; // 0 = Monday
  weekStart.setDate(weekStart.getDate() - diff);
  weekStart.setHours(0, 0, 0, 0);
  const weekStartIso = weekStart.toISOString();

  // Today window for the "today's bookings" snapshot.
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);

  const [
    weekEarningsRes,
    todayBookingsRes,
    waitingBookingsRes,
    setupCounts,
  ] = await Promise.all([
    isLive
      ? adminDb
          .from("bookings")
          .select("id, provider_services(price)")
          .eq("provider_id", provider.id)
          .eq("status", "completed")
          .gte("booking_date", weekStartIso)
      : Promise.resolve({ data: [] as Array<{ id: string; provider_services: { price: number } | { price: number }[] | null }> }),
    isLive
      ? adminDb
          .from("bookings")
          .select("id", { count: "exact", head: true })
          .eq("provider_id", provider.id)
          .in("status", ["confirmed", "pending"])
          .gte("booking_date", todayStart.toISOString().slice(0, 10))
          .lt("booking_date", tomorrowStart.toISOString().slice(0, 10))
      : Promise.resolve({ count: 0 }),
    isLive
      ? adminDb
          .from("bookings")
          .select(
            "id, booking_date, pending_expires_at, provider_services(custom_name, price), users(full_name)",
          )
          .eq("provider_id", provider.id)
          .eq("status", "pending")
          .order("pending_expires_at", { ascending: true })
          .limit(3)
      : Promise.resolve({ data: [] as Array<{ id: string; booking_date: string; pending_expires_at: string | null; provider_services: { custom_name: string | null; price: number } | null; users: { full_name: string } | null }> }),
    isSetup
      ? Promise.all([
          adminDb
            .from("portfolio_photos")
            .select("id", { count: "exact", head: true })
            .eq("provider_id", provider.id),
          adminDb
            .from("provider_services")
            .select("id", { count: "exact", head: true })
            .eq("provider_id", provider.id)
            .eq("is_active", true),
          adminDb
            .from("provider_weekly_hours")
            .select("provider_id", { count: "exact", head: true })
            .eq("provider_id", provider.id),
        ])
      : Promise.resolve(null),
  ]);

  // Calculate week earnings from the bookings row prices.
  let weekEarnings = 0;
  for (const b of weekEarningsRes.data ?? []) {
    const ps = b.provider_services;
    if (!ps) continue;
    if (Array.isArray(ps)) {
      for (const row of ps) weekEarnings += Number(row.price ?? 0);
    } else {
      weekEarnings += Number(ps.price ?? 0);
    }
  }

  const todayBookingCount = todayBookingsRes.count ?? 0;
  const waitingBookings = waitingBookingsRes.data ?? [];

  let setupProgress = { done: 0, total: 4 };
  if (isSetup && setupCounts) {
    const [photoRes, serviceRes, hoursRes] = setupCounts;
    const hasBio = Boolean(provider.bio?.trim());
    const hasAddress = Boolean(provider.salon_address_full?.trim());
    const hasService = (serviceRes.count ?? 0) >= 1;
    const hasHours = (hoursRes.count ?? 0) >= 1;
    const hasPhotos = (photoRes.count ?? 0) >= 3;
    // "Tell clients about you" = bio + address, one task
    const aboutDone = hasBio && hasAddress;
    setupProgress = {
      done: [aboutDone, hasService, hasHours, hasPhotos].filter(Boolean).length,
      total: 4,
    };
  }

  const quickActions = [
    { href: "/dashboard/services", label: "Add a service", icon: ListPlus },
    { href: "/dashboard/availability", label: "Set hours", icon: Clock },
    { href: "/dashboard/profile", label: "Add a photo", icon: ImagePlus },
  ];

  return (
    <div className="space-y-6">
      {params.error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{params.error}</p>
        </div>
      )}

      {/* ── Hero card ── */}
      {isSetup ? (
        <Link
          href="/dashboard/get-started"
          className="group block overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-gray-900"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-900/40">
                Finish setup
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.01em] text-gray-900">
                Hi {firstName} — let&apos;s finish your profile
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {setupProgress.done} of {setupProgress.total} steps done. We usually review within 24 hours.
              </p>
            </div>
            <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-gray-900/60 transition-transform group-hover:translate-x-0.5" />
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full bg-gray-900 transition-all"
              style={{ width: `${(setupProgress.done / setupProgress.total) * 100}%` }}
            />
          </div>
        </Link>
      ) : isReview ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-900/40">
            In review
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-[-0.01em] text-gray-900">
            We&apos;re checking your profile
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            You&apos;ll get an email within 24 hours. You can still edit your menu, hours, and photos while you wait.
          </p>
        </div>
      ) : isSuspended ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
            Account paused
          </p>
          <h2 className="mt-1 text-lg font-semibold text-amber-900">
            Your profile is paused
          </h2>
          <p className="mt-1 text-sm text-amber-800">
            Contact support to get back on Handpick.
          </p>
        </div>
      ) : (
        <Link
          href="/dashboard/bookings"
          className="group block overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-gray-900"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-900/40">
                Today
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.01em] text-gray-900">
                Welcome back, {firstName}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {todayBookingCount === 0
                  ? "No bookings today. Enjoy your day."
                  : `${todayBookingCount} booking${todayBookingCount === 1 ? "" : "s"} on your schedule today.`}
              </p>
            </div>
            <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-gray-900/60 transition-transform group-hover:translate-x-0.5" />
          </div>
        </Link>
      )}

      {/* ── Earnings card — always present, leads with the 0% story ── */}
      <Link
        href="/dashboard/earnings"
        className="group block rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-gray-900"
      >
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <DollarSign className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-900/40">
              This week
            </p>
            <p className="mt-0.5 text-2xl font-semibold tabular-nums tracking-[-0.01em] text-gray-900">
              ${weekEarnings.toFixed(0)}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Handpick took <span className="font-semibold text-emerald-600">$0</span>. You keep every dollar.
            </p>
          </div>
          <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5" />
        </div>
      </Link>

      {/* ── Bookings needing attention ── */}
      {isLive && waitingBookings.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Waiting for you</h3>
            <Link
              href="/dashboard/bookings"
              className="text-xs font-medium text-gray-500 hover:text-gray-900"
            >
              See all
            </Link>
          </div>
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
            {waitingBookings.map((b) => {
              const customerName =
                (b.users as unknown as { full_name: string } | null)?.full_name ?? "Customer";
              const serviceName =
                (b.provider_services as unknown as { custom_name: string | null } | null)?.custom_name ??
                "Service";
              const deadline = b.pending_expires_at ? new Date(b.pending_expires_at) : null;
              const deadlineLabel = deadline ? formatDeadline(deadline) : null;
              return (
                <li key={b.id}>
                  <Link
                    href={`/dashboard/bookings/${b.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {customerName} · {serviceName}
                      </p>
                      {deadlineLabel && (
                        <p className="mt-0.5 text-xs text-amber-600">
                          Reply by {deadlineLabel}
                        </p>
                      )}
                    </div>
                    <ArrowRight className="h-4 w-4 text-gray-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* ── Quick actions ── */}
      <section>
        <h3 className="mb-2 text-sm font-semibold text-gray-900">Quick actions</h3>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((a) => {
            const Icon = a.icon;
            return (
              <Link
                key={a.href}
                href={a.href}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-sm font-medium text-gray-900 hover:border-gray-900"
              >
                <Icon className="h-3.5 w-3.5" />
                {a.label}
              </Link>
            );
          })}
          {isLive && (
            <Link
              href="/dashboard/profile"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-sm font-medium text-gray-900 hover:border-gray-900"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share profile
            </Link>
          )}
        </div>
      </section>

      {isLive && waitingBookings.length === 0 && todayBookingCount === 0 && (
        <div className="rounded-xl border border-dashed border-gray-200 bg-white/50 p-5 text-center">
          <Sparkles className="mx-auto h-5 w-5 text-gray-400" />
          <p className="mt-2 text-sm text-gray-500">
            All quiet. Share your profile link to bring in more clients.
          </p>
        </div>
      )}
    </div>
  );
}

function formatDeadline(d: Date): string {
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (isToday) return `${time} today`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate();
  if (isTomorrow) return `${time} tomorrow`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + ` ${time}`;
}
