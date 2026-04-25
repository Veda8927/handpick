"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { headers } from "next/headers";
import { APP_CONFIG } from "@/config/app";
import { rateLimit, AUTH_LIMITS, formatRetryAfter } from "@/lib/rate-limit";
import { setFlash } from "@/lib/flash";
import {
  canAccessProviderDashboard,
  canAccessProviderOnboardingPath,
  canAccessProviderStatusPage,
  canProviderUseCustomerPath,
  getSafeNextPath,
} from "@/lib/provider-flow";
import { getProviderOnboardingResume } from "@/lib/provider-onboarding-server";

// Helpers: set a flash cookie and then redirect. The client pages
// (login/signup) read the flash server-side and render it as the initial
// error/message. Query strings stay free of leaky error text.
async function loginError(message: string, next?: string): Promise<never> {
  await setFlash({ error: message });
  redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
}
async function loginMessage(message: string, next?: string): Promise<never> {
  await setFlash({ message });
  redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
}
async function signupError(message: string, next?: string): Promise<never> {
  await setFlash({ error: message });
  redirect(next && next !== "/" ? `/signup?next=${encodeURIComponent(next)}` : "/signup");
}
async function signupMessage(message: string, next?: string): Promise<never> {
  await setFlash({ message });
  redirect(next && next !== "/" ? `/signup?next=${encodeURIComponent(next)}` : "/signup");
}
import { getClientIp } from "@/lib/client-ip";

export async function signUp(formData: FormData) {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const origin = (await headers()).get("origin") || APP_CONFIG.url;

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const firstName = (formData.get("first_name") as string) || "";
  const lastName = (formData.get("last_name") as string) || "";
  const fullName = `${firstName} ${lastName}`.trim() || (formData.get("full_name") as string);
  const next = getSafeNextPath(formData.get("next") as string | null, "/");
  const callbackUrl = new URL("/api/auth/callback", origin);
  callbackUrl.searchParams.set("next", next);

  // Rate limit: 3 signups per hour per IP
  const ip = await getClientIp();
  const rl = await rateLimit(ip, AUTH_LIMITS.signup);
  if (!rl.ok) {
    const retry = formatRetryAfter(rl.retryAfterMs ?? 0);
    await signupError(`Too many signup attempts. Try again in ${retry}.`, next);
  }

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: callbackUrl.toString(),
      data: { full_name: fullName },
    },
  });

  if (authError) {
    console.error("[signUp] Supabase auth error:", authError.message, authError.status);
    const errMsg = authError.message?.toLowerCase() ?? "";
    const isRateLimit = errMsg.includes("rate limit");
    const msg = isRateLimit
      ? "Too many signup attempts. Please try again later."
      : `Unable to create account: ${authError.message}`;
    await signupError(msg, next);
  }

  if (authData.user) {
    // Use admin client - user session isn't active yet after signUp
    let profileError;
    const { error: insertErr } = await adminDb.from("users").insert({
      id: authData.user.id,
      email,
      full_name: fullName,
      first_name: firstName,
      last_name: lastName,
      role: "customer",
    });

    if (insertErr?.message?.includes("first_name") || insertErr?.message?.includes("last_name")) {
      const { error: fallbackErr } = await adminDb.from("users").insert({
        id: authData.user.id,
        email,
        full_name: fullName,
        role: "customer",
      });
      profileError = fallbackErr;
    } else {
      profileError = insertErr;
    }

    if (profileError && !profileError.message.includes("duplicate")) {
      await signupError("Failed to create profile. Please try again.", next);
    }
  }

  // If email confirmation is disabled, the user is already signed in
  if (authData.session) {
    redirect(next);
  }

  await signupMessage("Check your email to confirm your account.", next);
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const portal = formData.get("portal") as string | null;
  // Read `next` from either the form field OR the Referer URL's query string.
  // The Referer fallback handles the case where `useSearchParams` hadn't
  // hydrated on the client when the form was first rendered.
  let next = formData.get("next") as string | null;
  if (!next || next === "/") {
    const referer = (await headers()).get("referer");
    if (referer) {
      try {
        const refererUrl = new URL(referer);
        const paramNext = refererUrl.searchParams.get("next");
        if (paramNext) next = paramNext;
      } catch {
        // bad referer header - ignore
      }
    }
  }

  // Rate limit: 5 attempts per 15min per (email + IP) - this throttles both
  // distributed attacks on one account AND brute-force from one IP
  const ip = await getClientIp();
  const identifier = `${email?.toLowerCase() ?? "noemail"}|${ip}`;
  const rl = await rateLimit(identifier, AUTH_LIMITS.login);
  if (!rl.ok) {
    const retry = formatRetryAfter(rl.retryAfterMs ?? 0);
    // Log the lockout attempt (best-effort; ignore failures)
    void logLoginAttempt({ email, ip, success: false, reason: "rate_limited" });
    await loginError(`Too many attempts. Try again in ${retry}.`);
  }

  const { data: signInData, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    await supabase.auth.signOut();
    void logLoginAttempt({ email, ip, success: false, reason: "invalid_credentials" });
    // Generic error - never reveal which field was wrong (prevents email enumeration)
    await loginError("Invalid email or password");
  }

  // Block deactivated accounts and route by role
  if (signInData.user) {
    const adminDb = createAdminClient();
    const { data: profile } = await adminDb
      .from("users")
      .select("deactivated_at, role")
      .eq("id", signInData.user.id)
      .single();

    if (profile?.deactivated_at) {
      await supabase.auth.signOut();
      void logLoginAttempt({ email, ip, success: false, reason: "deactivated" });
      await loginError(`Your account is deactivated. Email ${APP_CONFIG.supportEmail} to reactivate.`);
    }

    void logLoginAttempt({ email, ip, success: true, reason: "ok" });

    // Customer accounts cannot enter the professional portal until they add a
    // provider profile. Provider accounts can still use customer pages.
    if (portal === "professional" && profile?.role === "customer") {
      await supabase.auth.signOut();
      await loginError("This is a customer account. Please use the Customer portal to sign in.");
    }

    // Role-based redirect: admin → admin login portal, provider → dashboard or status
    if (profile?.role === "admin") {
      // Admins should use /admin/login - sign them out of the consumer portal
      await supabase.auth.signOut();
      redirect("/admin/login");
    }
    if (profile?.role === "provider") {
      const providerResume = await getProviderOnboardingResume(
        adminDb,
        signInData.user.id
      );

      if (!providerResume.status) {
        await supabase.auth.signOut();
        return loginError(`Your professional account setup is incomplete. Email ${APP_CONFIG.supportEmail} for help.`);
      }

      const safeNext = getSafeNextPath(next, "/");
      if (portal === "customer" && canProviderUseCustomerPath(safeNext)) {
        redirect(safeNext);
      }
      if (safeNext.startsWith("/dashboard") && canAccessProviderDashboard(providerResume.status)) {
        redirect(safeNext);
      }
      if (canAccessProviderOnboardingPath(providerResume.status, safeNext)) {
        redirect(safeNext);
      }
      if (safeNext.startsWith("/application-status") && canAccessProviderStatusPage(providerResume.status)) {
        redirect(safeNext);
      }

      redirect(providerResume.path);
    }
  } else {
    void logLoginAttempt({ email, ip, success: true, reason: "ok" });
  }

  const redirectTo = getSafeNextPath(next, "/");
  redirect(redirectTo);
}

/** Best-effort async log. Failures are swallowed - never block auth on logging. */
async function logLoginAttempt(entry: {
  email: string;
  ip: string;
  success: boolean;
  reason: string;
}) {
  try {
    const adminDb = createAdminClient();
    await adminDb.from("login_attempts").insert({
      email: entry.email?.toLowerCase() ?? null,
      ip: entry.ip,
      success: entry.success,
      reason: entry.reason,
      user_agent: (await headers()).get("user-agent")?.slice(0, 500) ?? null,
    });
  } catch {
    // Swallow - auth must not fail if logging fails
  }
}

export async function signInWithGoogle(formData: FormData) {
  const supabase = await createClient();
  const origin = (await headers()).get("origin") || APP_CONFIG.url;
  const next = getSafeNextPath(formData.get("next") as string | null, "/");
  const roleIntent = formData.get("role_intent") as string | null;

  if (roleIntent === "provider") {
    await loginError("Professionals sign in with the email and password from their application.");
  }

  const callbackUrl = new URL("/api/auth/callback", origin);
  callbackUrl.searchParams.set("next", next);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl.toString(),
    },
  });

  if (error) {
    await loginError("Could not start Google sign-in. Please try again.");
  }

  if (data.url) {
    redirect(data.url);
  }
}

export async function signInWithApple(formData: FormData) {
  const supabase = await createClient();
  const origin = (await headers()).get("origin") || APP_CONFIG.url;
  const next = getSafeNextPath(formData.get("next") as string | null, "/");

  const callbackUrl = new URL("/api/auth/callback", origin);
  callbackUrl.searchParams.set("next", next);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "apple",
    options: {
      redirectTo: callbackUrl.toString(),
    },
  });

  if (error) {
    await loginError("Could not start Apple sign-in. Please try again.");
  }

  if (data.url) {
    redirect(data.url);
  }
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  await loginMessage("You've been signed out.");
}

export async function updateAccountSettings(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const firstName = (formData.get("first_name") as string | null)?.trim() ?? "";
  const lastName = (formData.get("last_name") as string | null)?.trim() ?? "";
  const email = (formData.get("email") as string | null)?.trim().toLowerCase() ?? "";

  if (!firstName || !email) {
    redirect(`/account/settings?error=${encodeURIComponent("Name and email are required.")}`);
  }

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailValid) {
    redirect(`/account/settings?error=${encodeURIComponent("Please enter a valid email address.")}`);
  }

  const fullName = [firstName, lastName].filter(Boolean).join(" ");
  const currentEmail = user.email?.trim().toLowerCase() ?? "";
  const pendingEmail = (user.new_email ?? "").trim().toLowerCase();
  const emailChanged = email !== currentEmail && email !== pendingEmail;

  const updatePayload: {
    email?: string;
    data: {
      full_name: string;
    };
  } = {
    data: { full_name: fullName },
  };

  if (emailChanged) {
    updatePayload.email = email;
  }

  const { data: updatedUserData, error: authError } = await supabase.auth.updateUser(updatePayload);

  if (authError) {
    const errMsg = authError.message?.toLowerCase() ?? "";
    const message = errMsg.includes("already") || errMsg.includes("exists")
      ? "An account with this email already exists."
      : "Could not update account. Please try again.";
    redirect(`/account/settings?error=${encodeURIComponent(message)}`);
  }

  const adminDb = createAdminClient();
  const dbUpdate: {
    full_name: string;
    first_name: string;
    last_name: string;
    email?: string;
  } = {
    full_name: fullName,
    first_name: firstName,
    last_name: lastName,
  };

  if (!emailChanged) {
    dbUpdate.email = currentEmail || email;
  }

  const { error: profileError } = await adminDb
    .from("users")
    .update(dbUpdate)
    .eq("id", user.id);

  if (profileError) {
    redirect(`/account/settings?error=${encodeURIComponent("Could not update account. Please try again.")}`);
  }

  const awaitingEmailConfirmation =
    emailChanged ||
    ((updatedUserData.user?.new_email ?? "").trim().toLowerCase() === email &&
      (updatedUserData.user?.email ?? "").trim().toLowerCase() !== email);

  const successMessage = awaitingEmailConfirmation
    ? "Profile updated. Check your email to confirm your new address."
    : "Account updated.";

  redirect(`/account/settings?message=${encodeURIComponent(successMessage)}`);
}

/**
 * Soft-deactivate the current user's account.
 * - Sets deactivated_at on their profile
 * - Signs them out of all sessions
 * - They cannot log in again until an admin reactivates them
 *   (or they can still contact support; auto-reactivation on login is intentionally
 *   NOT implemented because it defeats the purpose of deactivation)
 */
export async function deactivateAccount(formData: FormData) {
  const reason = (formData.get("reason") as string | null)?.slice(0, 500) ?? null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const adminDb = createAdminClient();

  // Mark the profile as deactivated
  const { error } = await adminDb
    .from("users")
    .update({
      deactivated_at: new Date().toISOString(),
      deactivation_reason: reason,
    })
    .eq("id", user.id);

  if (error) {
    redirect(`/account/settings?error=${encodeURIComponent("Could not deactivate account. Please try again.")}`);
  }

  // Sign out all sessions (current + all devices)
  await adminDb.auth.admin.signOut(user.id, "global");

  await loginMessage(`Your account has been deactivated. Email ${APP_CONFIG.supportEmail} to reactivate.`);
}

/**
 * Hard-delete the current user's account.
 * - Marks users.marked_for_deletion_at now
 * - Deactivates immediately
 * - A scheduled job (not implemented yet) will purge rows after 30 days
 * - User can reverse by contacting support within the grace window
 */
export async function deleteAccount(formData: FormData) {
  // Require the user to type "DELETE" as a confirmation
  const confirmation = formData.get("confirmation") as string;
  if (confirmation !== "DELETE") {
    redirect(`/account/settings?error=${encodeURIComponent("Please type DELETE to confirm.")}`);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const adminDb = createAdminClient();
  const now = new Date().toISOString();

  const { error } = await adminDb
    .from("users")
    .update({
      deactivated_at: now,
      marked_for_deletion_at: now,
      deactivation_reason: "user_requested_deletion",
    })
    .eq("id", user.id);

  if (error) {
    redirect(`/account/settings?error=${encodeURIComponent("Could not process deletion. Please try again.")}`);
  }

  // Sign out everywhere
  await adminDb.auth.admin.signOut(user.id, "global");

  await loginMessage("Account scheduled for deletion. You have 30 days to reverse this by contacting support.");
}

/**
 * Step 1 of password reset: user submits their email.
 * We ALWAYS redirect to a success page, regardless of whether the email exists.
 * This prevents email enumeration.
 */
export async function requestPasswordReset(formData: FormData) {
  const email = formData.get("email") as string;
  const origin = (await headers()).get("origin") || APP_CONFIG.url;

  // Rate limit per email to stop spammers from hammering someone's inbox
  const ip = await getClientIp();
  const rl = await rateLimit(`${email?.toLowerCase() ?? "noemail"}|${ip}`, AUTH_LIMITS.passwordReset);
  if (!rl.ok) {
    const retry = formatRetryAfter(rl.retryAfterMs ?? 0);
    redirect(`/forgot-password?error=${encodeURIComponent(`Too many attempts. Try again in ${retry}.`)}`);
  }

  if (email) {
    const supabase = await createClient();
    // Supabase sends a reset email with a link to /reset-password#access_token=...
    // If the email doesn't exist, Supabase silently returns ok - this is the right behavior.
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/reset-password`,
    });
  }

  // Always show the same success state - never reveal whether the email existed
  redirect("/forgot-password?sent=1");
}

/**
 * Step 2 of password reset: user submits a new password from the email link.
 * The user's session is ALREADY established by Supabase's URL hash handler
 * on the /reset-password page, so we just need to call updateUser.
 * After success, we invalidate all other sessions for that user.
 */
export async function confirmPasswordReset(formData: FormData) {
  const password = formData.get("password") as string;

  if (!password || password.length < 8) {
    redirect(`/reset-password?error=${encodeURIComponent("Password must be at least 8 characters")}`);
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/reset-password?error=${encodeURIComponent("Reset link is invalid or has expired")}`);
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    redirect(`/reset-password?error=${encodeURIComponent("Could not update password. Please try again.")}`);
  }

  // Invalidate ALL other sessions for this user - forces re-login from other devices.
  // Admin API is needed because the user's current client can only touch its own session.
  try {
    const adminDb = createAdminClient();
    await adminDb.auth.admin.signOut(user.id, "others");
  } catch {
    // Non-fatal: user's password is already changed
  }

  await loginMessage("Password updated. Please sign in.");
}
