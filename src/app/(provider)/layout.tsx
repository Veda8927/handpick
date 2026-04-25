import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { canAccessProviderWorkArea, getProviderHomePath } from "@/lib/provider-flow";

export default async function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "provider") redirect("/");

  // Check provider exists - redirect to join if no provider record
  const { data: provider } = await adminDb
    .from("providers")
    .select("status")
    .eq("user_id", user.id)
    .single();

  if (!provider) {
    console.error("[ProviderLayout] No provider record found for user:", user.id, "role:", profile?.role);
    redirect("/join");
  }

  if (!canAccessProviderWorkArea(provider.status)) {
    redirect(getProviderHomePath(provider.status));
  }

  return <>{children}</>;
}
