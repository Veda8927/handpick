import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { APP_CONFIG } from "@/config/app";
import { setFlash } from "@/lib/flash";
import {
  canAccessProviderDashboard,
  canAccessProviderOnboardingPath,
  canAccessProviderStatusPage,
  canProviderUseCustomerPath,
  getSafeNextPath,
} from "@/lib/provider-flow";
import { getProviderOnboardingResume } from "@/lib/provider-onboarding-server";

async function loginErrorRedirect(origin: string, message: string) {
  await setFlash({ error: message });
  return NextResponse.redirect(`${origin}/login`);
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = getSafeNextPath(searchParams.get("next"), "/");

  if (code) {
    const supabase = await createClient();
    const adminDb = createAdminClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // Idempotent upsert - handles both first-time OAuth users and email-confirm
      // flows where signUp already created the row. ignoreDuplicates prevents
      // overwriting existing profiles (keeps existing role, name, etc.)
      await adminDb.from("users").upsert(
        {
          id: data.user.id,
          email: data.user.email ?? "",
          full_name:
            data.user.user_metadata?.full_name ??
            data.user.user_metadata?.name ??
            data.user.email?.split("@")[0] ??
            "User",
          avatar_url: data.user.user_metadata?.avatar_url ?? null,
          role: "customer",
        },
        { onConflict: "id", ignoreDuplicates: true }
      );

      // Use admin client for role query (bypasses RLS)
      const { data: userProfile } = await adminDb
        .from("users")
        .select("role, deactivated_at")
        .eq("id", data.user.id)
        .single();

      // Block deactivated accounts
      if (userProfile?.deactivated_at) {
        await supabase.auth.signOut();
        return loginErrorRedirect(
          origin,
          `Your account is deactivated. Email ${APP_CONFIG.supportEmail} to reactivate.`
        );
      }

      // Route providers - check approval status
      if (userProfile?.role === "provider") {
        const providerResume = await getProviderOnboardingResume(
          adminDb,
          data.user.id
        );

        if (!providerResume.status) {
          await supabase.auth.signOut();
          return loginErrorRedirect(
            origin,
            `Your professional account setup is incomplete. Email ${APP_CONFIG.supportEmail} for help.`
          );
        }

        if (canProviderUseCustomerPath(next)) {
          return NextResponse.redirect(`${origin}${next}`);
        }
        if (next.startsWith("/dashboard") && canAccessProviderDashboard(providerResume.status)) {
          return NextResponse.redirect(`${origin}${next}`);
        }
        if (canAccessProviderOnboardingPath(providerResume.status, next)) {
          return NextResponse.redirect(`${origin}${next}`);
        }
        if (next.startsWith("/application-status") && canAccessProviderStatusPage(providerResume.status)) {
          return NextResponse.redirect(`${origin}${next}`);
        }

        return NextResponse.redirect(`${origin}${providerResume.path}`);
      }

      // Route admins
      if (userProfile?.role === "admin") {
        return NextResponse.redirect(`${origin}/admin/approvals`);
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return loginErrorRedirect(origin, "Could not authenticate");
}
