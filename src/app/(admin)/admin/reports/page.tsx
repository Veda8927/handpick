import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { redirect } from "next/navigation";
import { Users, CalendarCheck, CheckCircle2, TrendingUp, ShieldCheck, UserX, Clock, AlertCircle, ArrowRight, Award } from "lucide-react";


export default async function AdminReportsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();

  // Verify admin role
  const { data: dbUser } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (dbUser?.role !== "admin") redirect("/");

  // Fetch all KPI data in parallel
  const [
    { count: activeProviders },
    { count: totalBookings },
    { count: completedBookings },
    { count: ratedBookings },
    { count: guaranteeProviders },
    { count: deactivated },
    { count: pendingProviders },
    { count: newVerifiedBadges },
    { data: confirmedBookings },
  ] = await Promise.all([
    adminDb.from("providers").select("id", { count: "exact", head: true }).eq("status", "approved"),
    adminDb.from("bookings").select("id", { count: "exact", head: true }),
    adminDb.from("bookings").select("id", { count: "exact", head: true }).eq("status", "completed"),
    adminDb.from("ratings").select("id", { count: "exact", head: true }),
    adminDb.from("providers").select("id", { count: "exact", head: true }).eq("satisfaction_guarantee_active", true).eq("status", "approved"),
    adminDb.from("users").select("id", { count: "exact", head: true }).eq("is_active", false),
    adminDb.from("providers").select("id", { count: "exact", head: true }).eq("status", "pending"),
    adminDb.from("badges").select("id", { count: "exact", head: true }).eq("badge_type", "new_verified").eq("status", "active"),
    adminDb.from("bookings").select("created_at, updated_at").eq("status", "confirmed").limit(100),
  ]);

  let avgResponseHours = 0;
  if (confirmedBookings && confirmedBookings.length > 0) {
    const totalHours = confirmedBookings.reduce((sum, b) => {
      const created = new Date(b.created_at).getTime();
      const updated = new Date(b.updated_at).getTime();
      return sum + (updated - created) / (1000 * 60 * 60);
    }, 0);
    avgResponseHours = Math.round((totalHours / confirmedBookings.length) * 10) / 10;
  }

  const completionRate =
    (totalBookings ?? 0) > 0
      ? Math.round(((ratedBookings ?? 0) / (totalBookings ?? 1)) * 100)
      : 0;

  const KPI_ICONS = {
    "Active providers": { icon: Users, bg: "bg-[#1a2332]/10", color: "text-[#1a2332]" },
    "Booking requests": { icon: CalendarCheck, bg: "bg-[#5B4DA0]/10", color: "text-[#5B4DA0]" },
    "Completed bookings": { icon: CheckCircle2, bg: "bg-emerald-500/10", color: "text-[#1D7A4F]" },
    "Completion + rating rate": { icon: TrendingUp, bg: "bg-[#1a2332]/10", color: "text-[#1a2332]" },
    "Guarantee providers": { icon: ShieldCheck, bg: "bg-emerald-500/10", color: "text-[#1D7A4F]" },
    "Deactivated accounts": { icon: UserX, bg: "bg-red-50", color: "text-red-500" },
    "Pending approvals": { icon: AlertCircle, bg: "bg-amber-50", color: "text-amber-600" },
    "Avg response time": { icon: Clock, bg: "bg-[#5B4DA0]/10", color: "text-[#5B4DA0]" },
    "New & Verified badges": { icon: Award, bg: "bg-[#5B4DA0]/10", color: "text-[#5B4DA0]" },
  } as const;

  const kpis = [
    {
      label: "Active providers",
      value: activeProviders ?? 0,
      target: 15,
      unit: "",
    },
    {
      label: "Booking requests",
      value: totalBookings ?? 0,
      target: 50,
      unit: "",
    },
    {
      label: "Completed bookings",
      value: completedBookings ?? 0,
      target: null,
      unit: "",
    },
    {
      label: "Completion + rating rate",
      value: completionRate,
      target: 30,
      unit: "%",
    },
    {
      label: "Guarantee providers",
      value: guaranteeProviders ?? 0,
      target: 5,
      unit: "",
    },
    {
      label: "Deactivated accounts",
      value: deactivated ?? 0,
      target: 0,
      unit: "",
      invertColor: true,
    },
    {
      label: "Pending approvals",
      value: pendingProviders ?? 0,
      target: null,
      unit: "",
    },
    {
      label: "Avg response time",
      value: avgResponseHours,
      target: 12,
      unit: "hrs",
      invertColor: true,
    },
    {
      label: "New & Verified badges",
      value: newVerifiedBadges ?? 0,
      target: null,
      unit: "",
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
          KPI Dashboard
        </h1>
        <p className="mt-1 text-[13px] text-[#6B7280]">
          Fort Collins pilot performance
        </p>
      </div>

      <div>
        {/* KPI Grid */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {kpis.map((kpi) => {
            const atTarget =
              kpi.target === null
                ? true
                : kpi.invertColor
                ? kpi.value <= kpi.target
                : kpi.value >= kpi.target;

            const iconConfig = KPI_ICONS[kpi.label as keyof typeof KPI_ICONS];
            const Icon = iconConfig?.icon ?? TrendingUp;
            const iconBg = iconConfig?.bg ?? "bg-gray-100";
            const iconColor = iconConfig?.color ?? "text-[#6B7280]";

            return (
              <div
                key={kpi.label}
                className="rounded-2xl bg-white p-4 shadow-sm md:p-5"
              >
                {/* Icon badge */}
                <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
                  <Icon className={`h-4.5 w-4.5 ${iconColor}`} />
                </div>

                <p className="text-[24px] font-semibold tracking-[-0.01em] text-[#1a2332]">
                  {kpi.value}
                  {kpi.unit && (
                    <span className="ml-0.5 text-[14px] font-normal text-[#888]">
                      {kpi.unit}
                    </span>
                  )}
                </p>
                <p className="mt-1 text-[12px] text-[#6B7280]">{kpi.label}</p>
                {kpi.target !== null && (
                  <div className="mt-3">
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                          atTarget ? "bg-emerald-500" : "bg-amber-400"
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            kpi.invertColor
                              ? kpi.target === 0
                                ? kpi.value === 0
                                  ? 100
                                  : 50
                                : ((kpi.target - kpi.value) / kpi.target) * 100
                              : (kpi.value / kpi.target) * 100
                          )}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[10px] text-[#888]">
                      Target: {kpi.target}
                      {kpi.unit}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Recent bookings feed */}
        <div className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#1a2332]">
              Recent activity
            </h2>
            <span className="text-[12px] text-[#888]">Last 10 bookings</span>
          </div>
          <div className="mt-1 mb-4 h-px bg-gray-200/60" />
          <RecentBookings />
        </div>
      </div>
    </div>
  );
}

async function RecentBookings() {
  const adminDb = createAdminClient();

  const { data: bookings } = await adminDb
    .from("bookings")
    .select(
      `
      id, starts_at, status, agreed_price, created_at,
      users(full_name),
      providers(users(full_name)),
      provider_services(custom_name, service_templates(name))
    `
    )
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <div className="space-y-2">
      {(!bookings || bookings.length === 0) && (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
          <p className="text-[14px] text-[#888]">No bookings yet</p>
        </div>
      )}
      {(bookings ?? []).map((b) => {
        const customer = b.users as unknown as { full_name: string } | null;
        const provider = b.providers as unknown as {
          users: { full_name: string };
        } | null;
        const service = b.provider_services as unknown as {
          custom_name: string | null;
          service_templates: { name: string } | null;
        } | null;

        const statusConfig: Record<string, { text: string; bg: string; border: string }> = {
          pending: { text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200/60" },
          confirmed: { text: "text-[#1D7A4F]", bg: "bg-emerald-500/10", border: "border-emerald-200/60" },
          completed: { text: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200/60" },
          auto_cancelled: { text: "text-[#6B7280]", bg: "bg-gray-50", border: "border-gray-200/60" },
          cancelled_by_customer: { text: "text-[#6B7280]", bg: "bg-gray-50", border: "border-gray-200/60" },
          cancelled_by_provider: { text: "text-[#6B7280]", bg: "bg-gray-50", border: "border-gray-200/60" },
          flagged: { text: "text-red-600", bg: "bg-red-50", border: "border-red-200/60" },
        };
        const sc = statusConfig[b.status] ?? { text: "text-[#888]", bg: "bg-gray-50", border: "border-gray-200/60" };

        return (
          <div
            key={b.id}
            className="flex items-center justify-between rounded-xl bg-white px-4 py-3.5 shadow-sm"
          >
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[14px] text-[#1a2332]">
                <span className="font-medium truncate">{customer?.full_name ?? "Customer"}</span>
                <ArrowRight className="h-3 w-3 shrink-0 text-[#888]" />
                <span className="font-medium truncate">{provider?.users?.full_name ?? "Provider"}</span>
              </p>
              <p className="mt-0.5 text-[12px] text-[#6B7280]">
                {service?.service_templates?.name ?? service?.custom_name ?? "Service"} &middot;{" "}
                {new Date(b.starts_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  timeZone: "America/Denver",
                })}
              </p>
            </div>
            <div className="ml-4 flex items-center gap-3 text-right">
              <span className={`rounded-full border ${sc.border} ${sc.bg} px-2.5 py-0.5 text-[10px] font-medium ${sc.text}`}>
                {b.status.replace(/_/g, " ")}
              </span>
              <p className="text-[14px] font-medium text-[#1a2332]">${Number(b.agreed_price).toFixed(0)}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
