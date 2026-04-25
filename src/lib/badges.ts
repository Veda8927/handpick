import { createAdminClient } from "@/utils/supabase/admin";

/**
 * Check and update badge status for a provider.
 * Called after each new review is submitted.
 *
 * New & Verified badge rules (PRD 6.8):
 * - Auto-assigned when: <10 reviews AND 3+ portfolio photos AND joined within 90 days
 * - Auto-removed when: provider crosses 10 reviews
 */
export async function updateBadges(providerId: string) {
  const adminDb = createAdminClient();

  const { data: provider } = await adminDb
    .from("providers")
    .select("id, review_count, created_at")
    .eq("id", providerId)
    .single();

  if (!provider) return;

  const { count: photoCount } = await adminDb
    .from("portfolio_photos")
    .select("id", { count: "exact", head: true })
    .eq("provider_id", providerId);

  const daysSinceJoin = Math.floor(
    (Date.now() - new Date(provider.created_at).getTime()) / (1000 * 60 * 60 * 24)
  );

  // Check if New & Verified badge currently exists
  const { data: existingBadge } = await adminDb
    .from("badges")
    .select("id, status")
    .eq("provider_id", providerId)
    .eq("badge_type", "new_verified")
    .single();

  const qualifies =
    provider.review_count < 10 &&
    (photoCount ?? 0) >= 3 &&
    daysSinceJoin <= 90;

  if (qualifies && !existingBadge) {
    // Auto-assign
    await adminDb.from("badges").insert({
      provider_id: providerId,
      badge_type: "new_verified",
      status: "active",
    });
  } else if (!qualifies && existingBadge?.status === "active") {
    // Auto-revoke (expired)
    await adminDb
      .from("badges")
      .update({ status: "expired", revoked_at: new Date().toISOString() })
      .eq("id", existingBadge.id);
  }
}
