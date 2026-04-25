"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { headers } from "next/headers";
import { rateLimit, formatRetryAfter } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { setFlash } from "@/lib/flash";

/** Stricter rate limit for admin login: 3 attempts per 30 minutes */
const ADMIN_LOGIN_LIMIT = { name: "admin_login", max: 3, windowMs: 30 * 60 * 1000 } as const;

async function adminLoginError(message: string): Promise<never> {
  await setFlash({ error: message });
  redirect("/admin/login");
}

export async function adminSignIn(formData: FormData) {
  const supabase = await createClient();
  const adminDb = createAdminClient();

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  // Stricter rate limit for admin portal
  const ip = await getClientIp();
  const identifier = `admin|${email?.toLowerCase() ?? "noemail"}|${ip}`;
  const rl = await rateLimit(identifier, ADMIN_LOGIN_LIMIT);
  if (!rl.ok) {
    const retry = formatRetryAfter(rl.retryAfterMs ?? 0);
    await adminLoginError(`Too many attempts. Try again in ${retry}.`);
  }

  const { data: signInData, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Log failed admin login attempt
    try {
      await adminDb.from("login_attempts").insert({
        email: email?.toLowerCase() ?? null,
        ip,
        success: false,
        reason: "admin_invalid_credentials",
        user_agent: (await headers()).get("user-agent")?.slice(0, 500) ?? null,
      });
    } catch (e) { console.error("Failed to log admin login attempt:", e); }

    // Generic error - never reveal specifics
    await adminLoginError("Invalid credentials");
  }

  // Verify the user actually has admin role
  if (signInData.user) {
    const { data: profile } = await adminDb
      .from("users")
      .select("role, deactivated_at")
      .eq("id", signInData.user.id)
      .single();

    if (profile?.deactivated_at) {
      await supabase.auth.signOut();
      await adminLoginError("Invalid credentials");
    }

    if (profile?.role !== "admin") {
      // Sign out the non-admin user immediately - don't reveal that the account exists
      await supabase.auth.signOut();

      // Log the unauthorized attempt
      try {
        await adminDb.from("login_attempts").insert({
          email: email?.toLowerCase() ?? null,
          ip,
          success: false,
          reason: "admin_unauthorized_role",
          user_agent: (await headers()).get("user-agent")?.slice(0, 500) ?? null,
        });
      } catch (e) { console.error("Failed to log unauthorized admin access attempt:", e); }

      await adminLoginError("Invalid credentials");
    }

    // Log successful admin login. Requires migration 00006_admin_login_action.sql
    // to add 'admin_login' to admin_action_type and 'user' to admin_target_type.
    try {
      const { error: auditErr } = await adminDb.from("admin_actions").insert({
        admin_id: signInData.user.id,
        action_type: "admin_login",
        target_id: signInData.user.id,
        target_type: "user",
        notes: "Admin signed in",
      });
      if (auditErr) {
        console.error("admin_actions insert failed (admin_login):", auditErr);
      }
    } catch (e) {
      console.error("Failed to log successful admin login:", e);
    }
  }

  redirect("/admin/approvals");
}
