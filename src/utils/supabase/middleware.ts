import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import {
  canAccessProviderDashboard,
  canAccessProviderOnboardingPath,
  getRoleHomePath,
} from "@/lib/provider-flow";
import { getProviderOnboardingResume } from "@/lib/provider-onboarding-server";

// Routes that require authentication
const PROTECTED_ROUTES = ["/account", "/dashboard", "/admin", "/book"];

// Routes that should redirect to home if already authenticated
const AUTH_ROUTES = ["/login", "/signup"];

export const updateSession = async (request: NextRequest) => {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
    error: _authError,
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // Redirect unauthenticated users away from protected routes
  const isProtected = PROTECTED_ROUTES.some((route) =>
    pathname.startsWith(route)
  );
  // Allow /admin/login without auth (it's the admin login page itself)
  const isAdminLogin = pathname === "/admin/login";
  if (isProtected && !user && !isAdminLogin) {
    // Admin routes redirect to admin login, not the consumer login
    if (pathname.startsWith("/admin")) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect authenticated users away from auth pages - route by role
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  if (isAuthRoute && user) {
    const adminDb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    try {
      const { data: authProfile } = await adminDb
        .from("users")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (authProfile?.role === "provider") {
        const providerResume = await getProviderOnboardingResume(adminDb, user.id);

        return NextResponse.redirect(
          new URL(providerResume.path, request.url)
        );
      }

      return NextResponse.redirect(
        new URL(getRoleHomePath(authProfile?.role ?? "customer"), request.url)
      );
    } catch {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Role-based route protection
  // Use admin client to bypass RLS - the user's session may not be
  // fully available in the middleware context for RLS checks.
  // Skip /admin/login - it has its own role checking in the server action.
  if (user && (pathname.startsWith("/dashboard") || (pathname.startsWith("/admin") && !isAdminLogin))) {
    const adminDb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    let role: string | null | undefined;

    try {
      const { data: userProfile } = await adminDb
        .from("users")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      role = userProfile?.role;
    } catch {
      return NextResponse.redirect(new URL("/", request.url));
    }

    // Only providers in editable/live states can access /dashboard
    if (pathname.startsWith("/dashboard")) {
      if (role !== "provider") {
        return NextResponse.redirect(new URL("/", request.url));
      }

      const providerResume = await getProviderOnboardingResume(adminDb, user.id);

      if (
        !canAccessProviderDashboard(providerResume.status) &&
        !canAccessProviderOnboardingPath(providerResume.status, pathname)
      ) {
        return NextResponse.redirect(
          new URL(providerResume.path, request.url)
        );
      }
    }

    // Only admins can access /admin
    if (pathname.startsWith("/admin") && role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return supabaseResponse;
};
