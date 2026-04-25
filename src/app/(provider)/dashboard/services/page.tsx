import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import ServiceMenuClient, {
  type Category,
  type ServiceItem,
} from "./service-menu-client";
import ProviderSetupStepBanner from "@/components/provider/setup-step-banner";
import { getProviderSetupSteps } from "@/lib/provider-flow";

export const metadata = { title: "Services" };

export default async function ServicesPage() {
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

  const [servicesRes, groupsRes, hoursCountRes] = await Promise.all([
    adminDb
      .from("provider_services")
      .select(
        "id, group_id, custom_name, description, price, duration_mins, is_active, sort_order, service_templates(name)",
      )
      .eq("provider_id", provider.id)
      .order("sort_order"),
    adminDb
      .from("service_groups")
      .select("id, name, sort_order")
      .eq("provider_id", provider.id)
      .order("sort_order"),
    adminDb
      .from("provider_weekly_hours")
      .select("provider_id", { count: "exact", head: true })
      .eq("provider_id", provider.id),
  ]);

  const categories: Category[] = (groupsRes.data ?? []).map((g) => ({
    id: g.id as string,
    name: g.name as string,
    sort_order: (g.sort_order as number) ?? 0,
  }));

  const allServices: ServiceItem[] = (servicesRes.data ?? []).map((s) => {
    const fallback =
      (s.service_templates as unknown as { name: string } | null)?.name ?? "Service";
    return {
      id: s.id as string,
      category_id: (s.group_id as string | null) ?? null,
      name: (s.custom_name as string | null) ?? fallback,
      description: (s.description as string | null) ?? null,
      price: Number(s.price ?? 0),
      duration_mins: Number(s.duration_mins ?? 0),
      is_active: Boolean(s.is_active),
      sort_order: Number(s.sort_order ?? 0),
    };
  });

  const setupSteps = getProviderSetupSteps({
    bio: provider.bio,
    salonAddress: provider.salon_address_full,
    salonNeighbourhood: provider.salon_neighbourhood,
    portfolioPhotoCount: 0,
    serviceCount: allServices.filter((s) => s.is_active).length,
    availableSlotCount: hoursCountRes.count ?? 0,
  });
  const showSetupBanner =
    provider.status === "draft" || provider.status === "needs_revision";

  return (
    <div className="space-y-6">
      {showSetupBanner ? (
        <ProviderSetupStepBanner
          currentStepKey="services"
          steps={setupSteps}
          title="Your services"
          description="Add at least one service to continue."
          backHref="/dashboard/get-started"
          nextHref="/dashboard/availability"
          nextLabel="Next: availability"
          finishLaterHref="/"
          canProceed={setupSteps.find((s) => s.key === "services")?.done ?? false}
        />
      ) : (
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
            Services
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Organize what you offer. This is what customers see on your profile.
          </p>
        </div>
      )}

      <ServiceMenuClient
        initialCategories={categories}
        initialServices={allServices}
      />
    </div>
  );
}
