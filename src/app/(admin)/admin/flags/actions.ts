"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

type AdminActionResult =
  | { success: true; error?: undefined }
  | { success?: false; error: string };

async function checkAdminRateLimit(
  userId: string,
  scope: string
): Promise<AdminActionResult | null> {
  const ip = await getClientIp();
  const rl = await rateLimit(`admin_flags|${scope}|${userId}|${ip}`, AUTH_LIMITS.adminAction);
  if (!rl.ok) {
    return {
      error: `Too many admin actions. Try again in ${formatRetryAfter(rl.retryAfterMs ?? 0)}.`,
    };
  }
  return null;
}

export async function resolveFlag(
  providerId: string,
  notes?: string
): Promise<AdminActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const rateLimited = await checkAdminRateLimit(user.id, "resolve");
  if (rateLimited) return rateLimited;

  const adminDb = createAdminClient();

  // Verify admin role
  const { data: dbUser } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (dbUser?.role !== "admin") return { error: "Unauthorized: admin role required" };

  // Reset cancellation strikes and clear notes
  const { error } = await adminDb
    .from("providers")
    .update({
      cancellation_strikes: 0,
      admin_notes: notes || null,
    })
    .eq("id", providerId);

  if (error) {
    console.error("resolveFlag failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  // Log admin action
  await adminDb.from("admin_actions").insert({
    admin_id: user.id,
    action_type: "flag_resolved",
    target_id: providerId,
    target_type: "provider",
    notes: notes || "Flag resolved by admin",
  });

  revalidatePath("/admin/flags");
  return { success: true };
}

export async function suspendProvider(
  providerId: string,
  reason: string
): Promise<AdminActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const rateLimited = await checkAdminRateLimit(user.id, "suspend_provider");
  if (rateLimited) return rateLimited;

  const adminDb = createAdminClient();

  // Verify admin role
  const { data: dbUser } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (dbUser?.role !== "admin") return { error: "Unauthorized: admin role required" };

  const { data: provider } = await adminDb
    .from("providers")
    .select("user_id")
    .eq("id", providerId)
    .single();
  if (!provider) return { error: "Provider not found" };

  const { error } = await adminDb
    .from("providers")
    .update({ status: "suspended", admin_notes: reason })
    .eq("id", providerId);

  if (error) {
    console.error("suspendProvider failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  const now = new Date().toISOString();
  await adminDb
    .from("users")
    .update({
      deactivated_at: now,
      deactivation_reason: `suspended:${reason.slice(0, 250)}`,
    })
    .eq("id", provider.user_id);

  // Sign out the suspended provider
  await adminDb.auth.admin.signOut(provider.user_id, "global");

  // Log admin action. We surface audit-log errors to the server console
  // so enum drifts or RLS regressions are visible instead of silently
  // dropping audit entries.
  const { error: auditErr } = await adminDb.from("admin_actions").insert({
    admin_id: user.id,
    action_type: "provider_suspended",
    target_id: providerId,
    target_type: "provider",
    notes: reason,
  });
  if (auditErr) console.error("admin_actions insert failed (suspend):", auditErr);

  revalidatePath("/admin/flags");
  revalidatePath("/admin/approvals");
  return { success: true };
}

export async function resolveMisuseFlag(
  bookingId: string,
  notes?: string
): Promise<AdminActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const rateLimited = await checkAdminRateLimit(user.id, "resolve_misuse");
  if (rateLimited) return rateLimited;

  const adminDb = createAdminClient();

  // Verify admin role
  const { data: dbUser } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (dbUser?.role !== "admin") return { error: "Unauthorized: admin role required" };

  const { error } = await adminDb
    .from("bookings")
    .update({ misuse_flag_raised: false, misuse_flag_notes: notes || null })
    .eq("id", bookingId);

  if (error) {
    console.error("resolveMisuseFlag failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  const { error: auditErr } = await adminDb.from("admin_actions").insert({
    admin_id: user.id,
    action_type: "misuse_flag_resolved",
    target_id: bookingId,
    target_type: "booking",
    notes: notes || "Misuse flag resolved by admin",
  });
  if (auditErr) console.error("admin_actions insert failed (misuse):", auditErr);

  revalidatePath("/admin/flags");
  return { success: true };
}
