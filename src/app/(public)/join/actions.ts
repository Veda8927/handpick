"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import {
  getProviderHomePath,
  isMissingProviderOnboardingSchemaError,
  PROVIDER_ONBOARDING_MIGRATION_ERROR,
} from "@/lib/provider-flow";
import { getClientIp } from "@/lib/client-ip";
import { APP_CONFIG } from "@/config/app";
import type { ProviderStatus } from "@/lib/types/database";

import { randomBytes } from "crypto";

function generateSlug(fullName: string): string {
  const suffix = randomBytes(4).toString("hex");
  return (
    fullName
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim() +
    "-" +
    suffix
  );
}

async function rollbackProviderSignup(adminDb: ReturnType<typeof createAdminClient>, userId: string) {
  try {
    await adminDb.from("providers").delete().eq("user_id", userId);
    await adminDb.from("users").delete().eq("id", userId);
    await adminDb.auth.admin.deleteUser(userId);
  } catch {
    // Best effort only - we never want cleanup failures to mask the real error.
  }
}

async function saveProviderUserProfile(
  adminDb: ReturnType<typeof createAdminClient>,
  input: {
    mode: "insert" | "upsert";
    userId: string;
    email: string;
    fullName: string;
    firstName: string;
    lastName: string;
    phone: string;
  }
) {
  const profile = {
    id: input.userId,
    email: input.email,
    full_name: input.fullName,
    first_name: input.firstName,
    last_name: input.lastName,
    phone: input.phone,
    role: "provider" as const,
  };

  const { error: writeErr } =
    input.mode === "insert"
      ? await adminDb.from("users").insert({ ...profile, avatar_url: null })
      : await adminDb.from("users").upsert(profile, { onConflict: "id" });

  if (
    writeErr?.message?.includes("first_name") ||
    writeErr?.message?.includes("last_name")
  ) {
    const fallbackProfile = {
      id: input.userId,
      email: input.email,
      full_name: input.fullName,
      phone: input.phone,
      role: "provider" as const,
    };
    const { error: fallbackErr } =
      input.mode === "insert"
        ? await adminDb
            .from("users")
            .insert({ ...fallbackProfile, avatar_url: null })
        : await adminDb
            .from("users")
            .upsert(fallbackProfile, { onConflict: "id" });

    return fallbackErr;
  }

  return writeErr;
}

async function createOrGetProviderDraft(
  adminDb: ReturnType<typeof createAdminClient>,
  input: {
    userId: string;
    fullName: string;
    salonAddress: string;
    salonNeighbourhood: string;
    salonLat: number | null;
    salonLng: number | null;
    serviceCategory: string | null;
  }
) {
  const { data: existingProvider, error: existingProviderError } = await adminDb
    .from("providers")
    .select("id, status")
    .eq("user_id", input.userId)
    .maybeSingle();

  if (existingProviderError) {
    if (isMissingProviderOnboardingSchemaError(existingProviderError.message)) {
      return { error: PROVIDER_ONBOARDING_MIGRATION_ERROR };
    }
    return {
      error: "Failed to load your professional profile. Please try again.",
    };
  }

  if (existingProvider) {
    return {
      providerId: existingProvider.id as string,
      status: existingProvider.status as ProviderStatus | null,
      alreadyExists: true,
    };
  }

  const slug = generateSlug(input.fullName);
  const { data: provider, error: providerError } = await adminDb
    .from("providers")
    .insert({
      user_id: input.userId,
      slug,
      status: "draft",
      salon_address_full: input.salonAddress,
      salon_neighbourhood: input.salonNeighbourhood,
      salon_lat: input.salonLat,
      salon_lng: input.salonLng,
      service_category: input.serviceCategory,
    })
    .select("id, status")
    .single();

  if (providerError || !provider) {
    if (isMissingProviderOnboardingSchemaError(providerError?.message ?? null)) {
      return { error: PROVIDER_ONBOARDING_MIGRATION_ERROR };
    }
    return {
      error: "Failed to create your professional profile. Please try again.",
    };
  }

  return {
    providerId: provider.id as string,
    status: provider.status as ProviderStatus | null,
    alreadyExists: false,
  };
}

async function saveProviderSignupDetails(
  adminDb: ReturnType<typeof createAdminClient>,
  input: {
    userId: string;
    providerId: string;
    categoryRequestName: string | null;
    categoryRequestNotes: string | null;
    serviceCategory: string | null;
  }
) {
  // Store category request if profession wasn't listed (best-effort, table may not exist yet).
  if (input.categoryRequestName) {
    try {
      await adminDb.from("category_requests").insert({
        user_id: input.userId,
        requested_name: input.categoryRequestName,
        notes: input.categoryRequestNotes,
        status: "pending",
      });
    } catch (e) {
      console.error("Failed to insert category request:", e);
    }
  }

  if (!input.serviceCategory) return;

  const specialtyMapping: Record<string, string> = {
    hair_stylists: "cuts_styling",
    barbers: "beard_grooming",
    makeup_artists: "color",
    braids: "braids_locs",
  };
  const specialty = specialtyMapping[input.serviceCategory];
  if (specialty) {
    await adminDb.from("provider_specialties").insert({
      provider_id: input.providerId,
      specialty,
    });
  }
}

async function attachProfessionalProfileToUser(
  adminDb: ReturnType<typeof createAdminClient>,
  input: {
    userId: string;
    email: string;
    fullName: string;
    firstName: string;
    lastName: string;
    phone: string;
    salonAddress: string;
    salonNeighbourhood: string;
    salonLat: number | null;
    salonLng: number | null;
    serviceCategory: string | null;
    categoryRequestName: string | null;
    categoryRequestNotes: string | null;
  }
) {
  const providerResult = await createOrGetProviderDraft(adminDb, {
    userId: input.userId,
    fullName: input.fullName,
    salonAddress: input.salonAddress,
    salonNeighbourhood: input.salonNeighbourhood,
    salonLat: input.salonLat,
    salonLng: input.salonLng,
    serviceCategory: input.serviceCategory,
  });

  if ("error" in providerResult) {
    return { error: providerResult.error };
  }

  const profileError = await saveProviderUserProfile(adminDb, {
    mode: "upsert",
    userId: input.userId,
    email: input.email,
    fullName: input.fullName,
    firstName: input.firstName,
    lastName: input.lastName,
    phone: input.phone,
  });

  if (profileError) {
    return {
      error:
        "We created your professional profile, but could not update your account details. Please try again.",
    };
  }

  if (!providerResult.alreadyExists) {
    await saveProviderSignupDetails(adminDb, {
      userId: input.userId,
      providerId: providerResult.providerId,
      categoryRequestName: input.categoryRequestName,
      categoryRequestNotes: input.categoryRequestNotes,
      serviceCategory: input.serviceCategory,
    });
  }

  return { status: providerResult.status };
}

/**
 * Simplified provider signup - creates account with "draft" status.
 * Provider completes their profile (services, portfolio, etc.) post-login
 * via the dashboard onboarding wizard, then submits for approval.
 */
export async function submitProviderApplication(formData: FormData) {
  try {
    const supabase = await createClient();
    const adminDb = createAdminClient();
    const requestHeaders = await headers();
    const origin = requestHeaders.get("origin") || APP_CONFIG.url;
    const callbackUrl = new URL("/api/auth/callback", origin);
    callbackUrl.searchParams.set("next", "/dashboard/profile");

    // Extract form fields
    const firstName = (formData.get("first_name") as string) || "";
    const lastName = (formData.get("last_name") as string) || "";
    const fullName = (formData.get("full_name") as string) || `${firstName} ${lastName}`.trim();
    const email = ((formData.get("email") as string) || "").trim();
    const normalizedEmail = email.toLowerCase();
    const password = formData.get("password") as string;
    const phone = formData.get("phone") as string;
    const salonAddress = formData.get("salon_address") as string;
    const salonNeighbourhood = formData.get("salon_neighbourhood") as string;
    const salonLat = formData.get("salon_lat")
      ? Number(formData.get("salon_lat"))
      : null;
    const salonLng = formData.get("salon_lng")
      ? Number(formData.get("salon_lng"))
      : null;
    const serviceCategory = (formData.get("service_category") as string) || null;

    // Category request fields (if profession not listed)
    const categoryRequestName =
      (formData.get("category_request_name") as string) || null;
    const categoryRequestNotes =
      (formData.get("category_request_notes") as string) || null;

    const {
      data: { user: existingUser },
    } = await supabase.auth.getUser();

    // Validation
    if (!fullName || !email || !phone) {
      return { error: "All fields are required." };
    }
    if (!existingUser && !password) {
      return { error: "All fields are required." };
    }
    if (!existingUser && password.length < 8) {
      return { error: "Password must be at least 8 characters." };
    }
    if (!salonAddress || !salonNeighbourhood) {
      return { error: "Business address and neighbourhood are required." };
    }

    // Rate limit: keep provider applications aligned with other signup flows.
    const ip = await getClientIp();
    const rl = await rateLimit(ip, AUTH_LIMITS.signup);
    if (!rl.ok) {
      return {
        error: `Too many application attempts. Try again in ${formatRetryAfter(
          rl.retryAfterMs ?? 0
        )}.`,
      };
    }

    if (existingUser) {
      const { data: existingProfile } = await adminDb
        .from("users")
        .select("email, role")
        .eq("id", existingUser.id)
        .maybeSingle();

      const signedInEmail = (
        existingUser.email ||
        existingProfile?.email ||
        ""
      ).toLowerCase();

      if (existingProfile?.role === "admin") {
        return {
          error:
            "Admin accounts cannot be used as professional profiles. Sign out and use a customer account.",
        };
      }

      if (signedInEmail && normalizedEmail !== signedInEmail) {
        return {
          error:
            "You're signed in with a different email. Use your current account email or sign out first.",
        };
      }

      const providerResult = await attachProfessionalProfileToUser(adminDb, {
        userId: existingUser.id,
        email: signedInEmail || normalizedEmail,
        fullName,
        firstName,
        lastName,
        phone,
        salonAddress,
        salonNeighbourhood,
        salonLat,
        salonLng,
        serviceCategory,
        categoryRequestName,
        categoryRequestNotes,
      });

      if ("error" in providerResult) {
        return { error: providerResult.error };
      }

      redirect(getProviderHomePath(providerResult.status));
    }

    // 1. Create auth account
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        emailRedirectTo: callbackUrl.toString(),
        data: { full_name: fullName },
      },
    });

    if (authError) {
      const msg = authError.message?.toLowerCase() ?? "";
      if (msg.includes("already registered") || msg.includes("duplicate")) {
        const { data: existingAuthData, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password,
          });

        if (signInError || !existingAuthData.user) {
          return {
            error:
              "That email already has an account. Enter that account's password here, or sign in first and return to Join as a Pro.",
          };
        }

        const { data: existingProfile } = await adminDb
          .from("users")
          .select("email, role")
          .eq("id", existingAuthData.user.id)
          .maybeSingle();

        if (existingProfile?.role === "admin") {
          await supabase.auth.signOut();
          return {
            error:
              "Admin accounts cannot be used as professional profiles. Sign out and use a customer account.",
          };
        }

        const providerResult = await attachProfessionalProfileToUser(adminDb, {
          userId: existingAuthData.user.id,
          email: existingProfile?.email?.toLowerCase() || normalizedEmail,
          fullName,
          firstName,
          lastName,
          phone,
          salonAddress,
          salonNeighbourhood,
          salonLat,
          salonLng,
          serviceCategory,
          categoryRequestName,
          categoryRequestNotes,
        });

        if ("error" in providerResult) {
          return { error: providerResult.error };
        }

        redirect(getProviderHomePath(providerResult.status));
      }
      if (msg.includes("rate limit")) {
        return { error: "Too many application attempts. Please try again later." };
      }
      return { error: "We could not create your professional account. Please try again." };
    }

    if (!authData.user) {
      return { error: "Failed to create account. Please try again." };
    }

    const userId = authData.user.id;

    // 2. Create user profile with provider role
    const userError = await saveProviderUserProfile(adminDb, {
      mode: "insert",
      userId,
      email: normalizedEmail,
      fullName,
      firstName,
      lastName,
      phone,
    });

    if (userError) {
      await rollbackProviderSignup(adminDb, userId);
      if (userError.message.includes("duplicate")) {
        return {
          error:
            "That email already has an account. Sign in first, then return here to add a professional profile to the same account.",
        };
      }
      return { error: "Failed to create your professional profile. Please try again." };
    }

    // 3. Create provider record with "draft" status.
    // Providers continue through guided setup, then explicitly submit for review.
    const providerResult = await createOrGetProviderDraft(adminDb, {
      userId,
      fullName,
      salonAddress,
      salonNeighbourhood,
      salonLat,
      salonLng,
      serviceCategory,
    });

    if ("error" in providerResult) {
      await rollbackProviderSignup(adminDb, userId);
      return { error: providerResult.error };
    }

    await saveProviderSignupDetails(adminDb, {
      userId,
      providerId: providerResult.providerId,
      categoryRequestName,
      categoryRequestNotes,
      serviceCategory,
    });

    if (authData.session) redirect(getProviderHomePath(providerResult.status));

    redirect("/join/success");
  } catch (err: unknown) {
    // redirect() throws a special error - let it propagate
    if (err && typeof err === "object" && "digest" in err) throw err;
    console.error("[submitProviderApplication] Error:", err);
    return { error: "Something went wrong. Please try again." };
  }
}
