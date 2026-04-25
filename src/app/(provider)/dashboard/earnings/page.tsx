import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import EarningsClient from "./earnings-client";
import { buildLocalDateTime, formatDateYMD } from "@/lib/scheduling";
import { getProviderHomePath } from "@/lib/provider-flow";

export const metadata = { title: "Earnings" };

function monthStartYmd(year: number, monthOneBased: number, monthOffset: number): string {
  return new Date(Date.UTC(year, monthOneBased - 1 + monthOffset, 1))
    .toISOString()
    .slice(0, 10);
}

export default async function EarningsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const adminDb = createAdminClient();

  const { data: provider } = await adminDb
    .from("providers")
    .select("id, status")
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");
  if (provider.status !== "approved") redirect(getProviderHomePath(provider.status));

  // Compute month boundaries first so we can use them in both the
  // aggregate queries and the list fetch.
  const now = new Date();
  const [localYear, localMonth] = formatDateYMD(now).split("-").map(Number);
  const thisMonthYmd = monthStartYmd(localYear, localMonth, 0);
  const lastMonthYmd = monthStartYmd(localYear, localMonth, -1);
  const nextMonthYmd = monthStartYmd(localYear, localMonth, 1);
  const thisMonthStart = buildLocalDateTime(thisMonthYmd, "00:00")?.toISOString() ?? now.toISOString();
  const lastMonthStart =
    buildLocalDateTime(lastMonthYmd, "00:00")?.toISOString() ??
    new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000).toISOString();
  const nextMonthStart =
    buildLocalDateTime(nextMonthYmd, "00:00")?.toISOString() ??
    new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000).toISOString();

  // The list view is capped to the 100 most recent completed bookings so
  // providers with thousands of historical rows don't blow up the page.
  // For the three earnings totals we need every row — fetching only the
  // price columns keeps the payload tiny even with lots of history, and
  // we aggregate in application code. If this ever becomes a hotspot,
  // move the aggregates into a dedicated RPC.
  const [{ data: recentRows }, { data: allEarningsRows }] = await Promise.all([
    adminDb
      .from("bookings")
      .select(
        `
        id, starts_at, service_type, agreed_price, home_visit_surcharge, status,
        provider_services(custom_name, template_id, service_templates(name))
      `
      )
      .eq("provider_id", provider.id)
      .eq("status", "completed")
      .order("starts_at", { ascending: false })
      .limit(100),
    adminDb
      .from("bookings")
      .select("starts_at, agreed_price, home_visit_surcharge")
      .eq("provider_id", provider.id)
      .eq("status", "completed"),
  ]);

  const completedBookings = (recentRows ?? []).map(
    (b: Record<string, unknown>) => ({
      id: b.id as string,
      starts_at: b.starts_at as string,
      service_type: b.service_type as string,
      agreed_price: Number(b.agreed_price),
      home_visit_surcharge: Number(b.home_visit_surcharge),
      service_name:
        (b.provider_services as Record<string, unknown>)?.custom_name ??
        ((b.provider_services as Record<string, unknown>)?.service_templates as Record<string, unknown>)?.name ??
        "Service",
    })
  );

  const rowTotal = (r: {
    agreed_price: unknown;
    home_visit_surcharge: unknown;
  }) => Number(r.agreed_price) + Number(r.home_visit_surcharge);

  const thisMonthEarnings = (allEarningsRows ?? [])
    .filter((r) => (r.starts_at as string) >= thisMonthStart && (r.starts_at as string) < nextMonthStart)
    .reduce((sum, r) => sum + rowTotal(r), 0);

  const lastMonthEarnings = (allEarningsRows ?? [])
    .filter(
      (r) =>
        (r.starts_at as string) >= lastMonthStart &&
        (r.starts_at as string) < thisMonthStart
    )
    .reduce((sum, r) => sum + rowTotal(r), 0);

  const allTimeEarnings = (allEarningsRows ?? []).reduce(
    (sum, r) => sum + rowTotal(r),
    0
  );

  return (
    <EarningsClient
      bookings={completedBookings as unknown as Parameters<typeof EarningsClient>[0]["bookings"]}
      thisMonth={thisMonthEarnings}
      lastMonth={lastMonthEarnings}
      allTime={allTimeEarnings}
    />
  );
}
