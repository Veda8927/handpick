"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

export async function toggleSatisfactionGuarantee(enable: boolean) {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const ip = await getClientIp();
  const rl = await rateLimit(`guarantee|${user.id}|${ip}`, AUTH_LIMITS.guaranteeToggle);
  if (!rl.ok) {
    return {
      error: `Too many guarantee updates. Try again in ${formatRetryAfter(rl.retryAfterMs ?? 0)}.`,
    };
  }

  const { data: provider } = await adminDb
    .from("providers")
    .select("id, satisfaction_guarantee_active")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  // We still do a best-effort pre-check so the common case returns a clean
  // error, but the hard guarantee is the `trg_enforce_guarantee_photo_minimum`
  // trigger added in migration 00009. The trigger closes the race where a
  // provider could delete photos between this check and the UPDATE below.
  if (enable) {
    const { count } = await adminDb
      .from("portfolio_photos")
      .select("id", { count: "exact", head: true })
      .eq("provider_id", provider.id);

    if ((count ?? 0) < 5) {
      return {
        error:
          "You need at least 5 portfolio photos to activate the Satisfaction Guarantee.",
      };
    }
  }

  const { error } = await adminDb
    .from("providers")
    .update({
      satisfaction_guarantee_active: enable,
      satisfaction_guarantee_approved_at: enable ? new Date().toISOString() : null,
    })
    .eq("id", provider.id);

  if (error) {
    // Surfaced from the DB trigger if the photo count fell below the
    // threshold between our pre-check and the UPDATE.
    if (error.message?.includes("at least 5 portfolio photos")) {
      return {
        error:
          "You need at least 5 portfolio photos to activate the Satisfaction Guarantee.",
      };
    }
    console.error("toggleSatisfactionGuarantee failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  // Manage badge
  if (enable) {
    const { data: existing } = await adminDb
      .from("badges")
      .select("id")
      .eq("provider_id", provider.id)
      .eq("badge_type", "satisfaction_guarantee")
      .eq("status", "active")
      .single();

    if (!existing) {
      await adminDb.from("badges").insert({
        provider_id: provider.id,
        badge_type: "satisfaction_guarantee",
        status: "active",
      });
    }
  } else {
    await adminDb
      .from("badges")
      .update({ status: "revoked", revoked_at: new Date().toISOString() })
      .eq("provider_id", provider.id)
      .eq("badge_type", "satisfaction_guarantee")
      .eq("status", "active");
  }

  revalidatePath("/dashboard");
  return { success: true };
}
