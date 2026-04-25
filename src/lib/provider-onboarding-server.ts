import type { createAdminClient } from "@/utils/supabase/admin";
import {
  canAccessProviderOnboarding,
  getProviderHomePath,
  getProviderSetupResumePath,
  type ProviderSubmissionSnapshot,
} from "@/lib/provider-flow";
import type { ProviderStatus } from "@/lib/types/database";

type AdminDb = ReturnType<typeof createAdminClient>;

export interface ProviderOnboardingResume {
  status: ProviderStatus | null;
  path: string;
  snapshot: ProviderSubmissionSnapshot | null;
}

export async function getProviderOnboardingResume(
  adminDb: AdminDb,
  userId: string
): Promise<ProviderOnboardingResume> {
  const { data: provider } = await adminDb
    .from("providers")
    .select("id, status, bio, salon_address_full, salon_neighbourhood")
    .eq("user_id", userId)
    .maybeSingle();

  if (!provider?.status) {
    return { status: null, path: "/join", snapshot: null };
  }

  const status = provider.status as ProviderStatus;

  if (!canAccessProviderOnboarding(status)) {
    return { status, path: getProviderHomePath(status), snapshot: null };
  }

  const [{ count: serviceCount }, { count: availableSlotCount }] =
    await Promise.all([
      adminDb
        .from("provider_services")
        .select("id", { count: "exact", head: true })
        .eq("provider_id", provider.id)
        .eq("is_active", true),
      adminDb
        .from("provider_weekly_hours")
        .select("provider_id", { count: "exact", head: true })
        .eq("provider_id", provider.id),
    ]);

  const snapshot: ProviderSubmissionSnapshot = {
    bio: provider.bio,
    salonAddress: provider.salon_address_full,
    salonNeighbourhood: provider.salon_neighbourhood,
    portfolioPhotoCount: 0,
    serviceCount: serviceCount ?? 0,
    availableSlotCount: availableSlotCount ?? 0,
  };

  return {
    status,
    path: getProviderSetupResumePath(snapshot),
    snapshot,
  };
}
