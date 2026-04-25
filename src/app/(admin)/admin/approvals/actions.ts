"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import {
  sendProviderApplicationApprovedEmail,
  sendProviderApplicationChangesRequestedEmail,
  sendProviderApplicationDeclinedEmail,
} from "@/lib/email";
import { APP_CONFIG } from "@/config/app";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

const MAX_ADMIN_NOTE_LEN = 2000;

type AdminActionResult =
  | { success: true; error?: undefined }
  | { success?: false; error: string };

async function checkAdminRateLimit(
  userId: string,
  scope: string
): Promise<AdminActionResult | null> {
  const ip = await getClientIp();
  const rl = await rateLimit(`admin_approvals|${scope}|${userId}|${ip}`, AUTH_LIMITS.adminAction);
  if (!rl.ok) {
    return {
      error: `Too many admin actions. Try again in ${formatRetryAfter(rl.retryAfterMs ?? 0)}.`,
    };
  }
  return null;
}

export async function approveProvider(
  providerId: string
): Promise<AdminActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const rateLimited = await checkAdminRateLimit(user.id, "approve");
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
    .select("user_id, status, users(email, full_name)")
    .eq("id", providerId)
    .single();
  if (!provider) return { error: "Provider not found" };

  // Only act on truly-pending applications. Two admins can click Approve
  // on the same row concurrently — the atomic `eq("status", "pending")`
  // guarantees only one UPDATE actually flips the row, and the second
  // caller sees zero rows returned and exits cleanly.
  const { data: updatedRow, error } = await adminDb
    .from("providers")
    .update({ status: "approved", admin_notes: null })
    .eq("id", providerId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("approveProvider failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  if (!updatedRow) {
    return {
      error:
        "This application is not pending — it may have already been handled by another admin.",
    };
  }

  await adminDb
    .from("users")
    .update({
      deactivated_at: null,
      deactivation_reason: null,
    })
    .eq("id", provider.user_id);

  // Log admin action
  const { error: auditErr } = await adminDb.from("admin_actions").insert({
    admin_id: user.id,
    action_type: "provider_approved",
    target_id: providerId,
    target_type: "provider",
  });
  if (auditErr) console.error("admin_actions insert failed (approve):", auditErr);

  // Auto-assign New & Verified badge. We check for an existing active
  // badge of this type first so a concurrent approval or a replay of the
  // action doesn't create duplicates. Even safer once a UNIQUE
  // (provider_id, badge_type) constraint lands in a follow-up migration.
  const { data: existingBadge } = await adminDb
    .from("badges")
    .select("id")
    .eq("provider_id", providerId)
    .eq("badge_type", "new_verified")
    .eq("status", "active")
    .maybeSingle();

  if (!existingBadge) {
    await adminDb.from("badges").insert({
      provider_id: providerId,
      badge_type: "new_verified",
      status: "active",
      granted_by: user.id,
    });
  }

  // Notify the provider. Failures are logged but not surfaced — the
  // DB decision is the source of truth.
  const providerUser = (provider as unknown as {
    users: { email: string; full_name: string } | null;
  }).users;

  if (providerUser?.email) {
    try {
      const emailResult = await sendProviderApplicationApprovedEmail({
        providerEmail: providerUser.email,
        providerName: providerUser.full_name ?? "there",
        dashboardUrl: `${APP_CONFIG.url}/dashboard`,
      });
      if (!emailResult.success) {
        console.error("approveProvider email failed:", emailResult.error);
      }
    } catch (emailErr) {
      console.error("approveProvider email threw:", emailErr);
    }
  }

  revalidatePath("/admin/approvals");
  revalidatePath("/dashboard");
  revalidatePath("/application-status");
  return { success: true };
}

export async function rejectProvider(
  providerId: string,
  reason: string
): Promise<AdminActionResult> {
  const trimmedReason = (reason?.trim() ?? "").slice(0, MAX_ADMIN_NOTE_LEN);
  if (!trimmedReason) return { error: "A reason is required to decline an application." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const rateLimited = await checkAdminRateLimit(user.id, "reject");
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
    .select("user_id, users(email, full_name)")
    .eq("id", providerId)
    .single();
  if (!provider) return { error: "Provider not found" };

  const providerUser = (provider as unknown as {
    users: { email: string; full_name: string } | null;
  }).users;

  const now = new Date().toISOString();

  // Only decline an application that's still pending. Prevents two admins
  // from racing a decline against an approve and overwriting each other.
  const { data: updatedRow, error } = await adminDb
    .from("providers")
    .update({ status: "rejected", admin_notes: trimmedReason })
    .eq("id", providerId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("rejectProvider failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  if (!updatedRow) {
    return {
      error:
        "This application is not pending — it may have already been handled by another admin.",
    };
  }

  const { error: userError } = await adminDb
    .from("users")
    .update({
      deactivated_at: now,
      deactivation_reason: `provider_rejected:${trimmedReason.slice(0, 250)}`,
    })
    .eq("id", provider.user_id);

  if (userError) {
    console.error("rejectProvider user update failed:", userError);
    return { error: "Something went wrong. Please try again." };
  }

  await adminDb.auth.admin.signOut(provider.user_id, "global");

  const { error: rejectAuditErr } = await adminDb.from("admin_actions").insert({
    admin_id: user.id,
    action_type: "provider_rejected",
    target_id: providerId,
    target_type: "provider",
    notes: trimmedReason,
  });
  if (rejectAuditErr) console.error("admin_actions insert failed (reject):", rejectAuditErr);

  // Notify the applicant by email (non-blocking — we log failures but still succeed).
  if (providerUser?.email) {
    const emailResult = await sendProviderApplicationDeclinedEmail({
      providerEmail: providerUser.email,
      providerName: providerUser.full_name ?? "there",
      reason: trimmedReason,
    });
    if (!emailResult.success) {
      console.error("rejectProvider email failed:", emailResult.error);
    }
  }

  revalidatePath("/admin/approvals");
  revalidatePath("/dashboard");
  revalidatePath("/application-status");
  return { success: true };
}

export async function sendFeedback(
  providerId: string,
  feedback: string
): Promise<AdminActionResult> {
  const trimmedFeedback = (feedback?.trim() ?? "").slice(0, MAX_ADMIN_NOTE_LEN);
  if (!trimmedFeedback) return { error: "Feedback cannot be empty." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const rateLimited = await checkAdminRateLimit(user.id, "feedback");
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
    .select("user_id, users(email, full_name)")
    .eq("id", providerId)
    .single();
  if (!provider) return { error: "Provider not found" };

  const providerUser = (provider as unknown as {
    users: { email: string; full_name: string } | null;
  }).users;

  // Only act on pending applications — don't re-open an already-handled row.
  const { data: updatedRow, error } = await adminDb
    .from("providers")
    .update({ status: "needs_revision", admin_notes: trimmedFeedback })
    .eq("id", providerId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("sendFeedback failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  if (!updatedRow) {
    return {
      error:
        "This application is not pending — it may have already been handled by another admin.",
    };
  }

  const { error: feedbackAuditErr } = await adminDb.from("admin_actions").insert({
    admin_id: user.id,
    action_type: "provider_feedback",
    target_id: providerId,
    target_type: "provider",
    notes: trimmedFeedback,
  });
  if (feedbackAuditErr) console.error("admin_actions insert failed (feedback):", feedbackAuditErr);

  if (providerUser?.email) {
    const emailResult = await sendProviderApplicationChangesRequestedEmail({
      providerEmail: providerUser.email,
      providerName: providerUser.full_name ?? "there",
      feedback: trimmedFeedback,
      dashboardUrl: `${APP_CONFIG.url}/dashboard`,
    });
    if (!emailResult.success) {
      console.error("sendFeedback email failed:", emailResult.error);
    }
  }

  revalidatePath("/admin/approvals");
  revalidatePath("/dashboard");
  revalidatePath("/application-status");
  return { success: true };
}
