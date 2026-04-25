import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";

/**
 * Lightweight "who am I" endpoint the client-side Navbar uses to
 * resolve the viewer's role without hitting RLS from the browser.
 *
 * Why this exists: the browser Supabase client occasionally returns
 * `null` when reading `users.role` right after hydration — either RLS
 * policies misbehave or the session JWT hasn't attached to the
 * request yet. When role is null the navbar's provider dropdown
 * collapses and the user gets silently routed to the customer
 * dashboard. Fetching through the server client (which uses cookies
 * directly) plus the admin client (which bypasses RLS) eliminates
 * both failure modes.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { user: null, role: null, fullName: null, providerSlug: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from("users")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle();

  let providerSlug: string | null = null;
  if (profile?.role === "provider") {
    const { data: provider } = await adminDb
      .from("providers")
      .select("slug")
      .eq("user_id", user.id)
      .maybeSingle();
    providerSlug = provider?.slug ?? null;
  }

  return NextResponse.json(
    {
      user: { id: user.id, email: user.email ?? null },
      role: (profile?.role as "customer" | "provider" | "admin" | null) ?? null,
      fullName: profile?.full_name ?? null,
      providerSlug,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
