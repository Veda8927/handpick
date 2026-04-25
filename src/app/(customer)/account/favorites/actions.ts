"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

// Backed by the `favorites` table added in migration 00010_favorites.sql.

export async function toggleFavorite(providerId: string, save: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const trimmed = (providerId ?? "").trim();
  if (!trimmed) return { error: "Missing provider." };

  const ip = await getClientIp();
  const rl = await rateLimit(`favorite|${user.id}|${ip}`, AUTH_LIMITS.favoriteMutation);
  if (!rl.ok) {
    return {
      error: `Too many saved-provider updates. Try again in ${formatRetryAfter(rl.retryAfterMs ?? 0)}.`,
    };
  }

  const adminDb = createAdminClient();

  if (save) {
    // Verify the provider exists and is approved before saving — no point
    // letting someone save a random UUID.
    const { data: provider } = await adminDb
      .from("providers")
      .select("id, status")
      .eq("id", trimmed)
      .maybeSingle();
    if (!provider) return { error: "Provider not found." };
    if (provider.status !== "approved") {
      return { error: "This provider isn't available to save right now." };
    }

    const { error } = await adminDb
      .from("favorites")
      .upsert(
        { customer_id: user.id, provider_id: trimmed },
        { onConflict: "customer_id,provider_id", ignoreDuplicates: true }
      );
    if (error) {
      console.error("toggleFavorite upsert failed:", error);
      return { error: "Something went wrong. Please try again." };
    }
  } else {
    const { error } = await adminDb
      .from("favorites")
      .delete()
      .eq("customer_id", user.id)
      .eq("provider_id", trimmed);
    if (error) {
      console.error("toggleFavorite delete failed:", error);
      return { error: "Something went wrong. Please try again." };
    }
  }

  revalidatePath("/account/favorites");
  revalidatePath("/browse");
  return { success: true };
}

export async function isFavorited(providerId: string): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const adminDb = createAdminClient();

  const { count } = await adminDb
    .from("favorites")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", user.id)
    .eq("provider_id", providerId);
  return (count ?? 0) > 0;
}
