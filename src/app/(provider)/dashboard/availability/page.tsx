import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import AvailabilityClient from "./availability-client";
import ProviderSetupStepBanner from "@/components/provider/setup-step-banner";
import { getProviderSetupSteps } from "@/lib/provider-flow";

export const metadata = { title: "Availability" };

export default async function AvailabilityPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();
  const { data: provider } = await adminDb
    .from("providers")
    .select("id, status, bio, salon_address_full, salon_neighbourhood")
    .eq("user_id", user.id)
    .single();
  if (!provider) redirect("/join");

  const [{ data: weeklyHours }, { data: pricingRules }, { count: serviceCount }] = await Promise.all([
    adminDb
      .from("provider_weekly_hours")
      .select("day_of_week, shift_index, open_at, close_at, pricing_rule_id")
      .eq("provider_id", provider.id)
      .order("day_of_week")
      .order("shift_index"),
    adminDb
      .from("pricing_rules")
      .select("id, name, adjustment_percent")
      .eq("provider_id", provider.id),
    adminDb
      .from("provider_services")
      .select("id", { count: "exact", head: true })
      .eq("provider_id", provider.id)
      .eq("is_active", true),
  ]);

  const rulesMap = new Map(
    (pricingRules ?? []).map((r) => [r.id as string, r.adjustment_percent as number]),
  );

  const shifts = (weeklyHours ?? []).map((h) => ({
    day_of_week: h.day_of_week as number,
    open_at: h.open_at as string,
    close_at: h.close_at as string,
    discount: h.pricing_rule_id ? Math.abs(rulesMap.get(h.pricing_rule_id as string) ?? 0) : 0,
  }));

  const setupSteps = getProviderSetupSteps({
    bio: provider.bio,
    salonAddress: provider.salon_address_full,
    salonNeighbourhood: provider.salon_neighbourhood,
    portfolioPhotoCount: 0,
    serviceCount: serviceCount ?? 0,
    availableSlotCount: shifts.length,
  });
  const showSetupBanner =
    provider.status === "draft" || provider.status === "needs_revision";

  return (
    <div className="space-y-6">
      {showSetupBanner ? (
        <ProviderSetupStepBanner
          currentStepKey="availability"
          steps={setupSteps}
          title="Your availability"
          description="Turn on the days you're open and set your hours."
          backHref="/dashboard/services"
          nextHref="/dashboard/get-started"
          nextLabel="Back to checklist"
          finishLaterHref="/"
          canProceed={setupSteps.find((s) => s.key === "availability")?.done ?? false}
        />
      ) : (
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
            Availability
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Turn on the days you&apos;re open. Customers can only book during these hours.
          </p>
        </div>
      )}

      <AvailabilityClient initialShifts={shifts} />
    </div>
  );
}
