"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

export async function respondToReview(ratingId: string, response: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const ip = await getClientIp();
  const rl = await rateLimit(`review_response|${user.id}|${ip}`, AUTH_LIMITS.reviewResponse);
  if (!rl.ok) {
    return {
      error: `Too many review responses. Try again in ${formatRetryAfter(rl.retryAfterMs ?? 0)}.`,
    };
  }

  const adminDb = createAdminClient();

  // Get the provider for the current user
  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!provider) return { error: "Provider not found" };

  // Verify this rating belongs to the provider
  const { data: rating } = await adminDb
    .from("ratings")
    .select("id, provider_id, provider_response")
    .eq("id", ratingId)
    .single();

  if (!rating) return { error: "Review not found" };
  if (rating.provider_id !== provider.id) return { error: "Unauthorized" };
  if (rating.provider_response) return { error: "Already responded to this review" };

  const trimmed = response.trim();
  if (!trimmed || trimmed.length > 1000) {
    return { error: "Response must be between 1 and 1000 characters" };
  }

  const { error } = await adminDb
    .from("ratings")
    .update({ provider_response: trimmed })
    .eq("id", ratingId);

  if (error) {
    console.error("respondToReview failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  revalidatePath("/dashboard/reviews");
  return { success: true };
}
