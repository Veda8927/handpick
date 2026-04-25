import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import ApplicationStatusClient from "./status-client";
import type { Metadata } from "next";
import {
  canAccessProviderDashboard,
  canAccessProviderStatusPage,
  getProviderHomePath,
} from "@/lib/provider-flow";

export const metadata: Metadata = { title: "Application Status" };
export const dynamic = "force-dynamic";

export default async function ApplicationStatusPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/application-status");

  const adminDb = createAdminClient();

  const { data: profile } = await adminDb
    .from("users")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "provider") redirect("/");

  const { data: provider } = await adminDb
    .from("providers")
    .select("id, status, admin_notes")
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");
  if (canAccessProviderDashboard(provider.status)) redirect("/dashboard");
  if (!canAccessProviderStatusPage(provider.status)) {
    redirect(getProviderHomePath(provider.status));
  }

  return (
    <ApplicationStatusClient
      fullName={profile?.full_name ?? ""}
      status={provider.status}
      adminNotes={provider.admin_notes}
    />
  );
}
