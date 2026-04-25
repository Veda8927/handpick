"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import {
  getProviderHomePath,
  isProviderReadyForReview,
  isMissingProviderOnboardingSchemaError,
  PROVIDER_ONBOARDING_MIGRATION_ERROR,
} from "@/lib/provider-flow";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

async function getProviderSubmissionSnapshot(userId: string) {
  const adminDb = createAdminClient();

  const { data: provider } = await adminDb
    .from("providers")
    .select("id, status, bio, salon_address_full, salon_neighbourhood")
    .eq("user_id", userId)
    .single();

  if (!provider) return null;

  const { count: serviceCount } = await adminDb
    .from("provider_services")
    .select("id", { count: "exact", head: true })
    .eq("provider_id", provider.id)
    .eq("is_active", true);

  const { count: availableSlotCount } = await adminDb
    .from("provider_weekly_hours")
    .select("provider_id", { count: "exact", head: true })
    .eq("provider_id", provider.id);

  return {
    provider,
    snapshot: {
      bio: provider.bio,
      salonAddress: provider.salon_address_full,
      salonNeighbourhood: provider.salon_neighbourhood,
      portfolioPhotoCount: 0,
      serviceCount: serviceCount ?? 0,
      availableSlotCount: availableSlotCount ?? 0,
    },
  };
}

export async function submitProviderForReview(): Promise<{ error?: string } | void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const ip = await getClientIp();
  const rl = await rateLimit(`provider_submit|${user.id}|${ip}`, AUTH_LIMITS.providerSubmitReview);
  if (!rl.ok) {
    return {
      error: `Too many submission attempts. Try again in ${formatRetryAfter(rl.retryAfterMs ?? 0)}.`,
    };
  }

  const submission = await getProviderSubmissionSnapshot(user.id);
  if (!submission) redirect("/join");

  if (!["draft", "needs_revision"].includes(submission.provider.status)) {
    redirect(getProviderHomePath(submission.provider.status));
  }

  if (!isProviderReadyForReview(submission.snapshot)) {
    return { error: "Complete all required setup steps before submitting." };
  }

  const adminDb = createAdminClient();
  const now = new Date().toISOString();

  const { error } = await adminDb
    .from("providers")
    .update({
      status: "pending",
      admin_notes: null,
      profile_submitted_at: now,
      setup_completed_at: now,
    })
    .eq("id", submission.provider.id);

  if (error) {
    return {
      error: isMissingProviderOnboardingSchemaError(error.message)
        ? PROVIDER_ONBOARDING_MIGRATION_ERROR
        : "Could not submit your profile for review. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/application-status");
  revalidatePath("/admin/approvals");
  redirect("/application-status");
}
