import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import DashboardShell from "./dashboard-shell";
import Navbar from "@/components/shared/navbar";
import type { ProviderStatus } from "@/lib/types/database";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const adminDb = createAdminClient();
  const { data: provider } = await adminDb
    .from("providers")
    .select("status")
    .eq("user_id", user.id)
    .single();

  const status = (provider?.status as ProviderStatus | null) ?? null;
  const setupMode = status === "draft" || status === "needs_revision";

  if (setupMode) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <Navbar />
        <div className="mx-auto max-w-2xl px-4 py-8 sm:py-10 md:px-6 lg:px-8">
          {children}
        </div>
      </div>
    );
  }

  return (
    <DashboardShell providerStatus={status}>
      {children}
    </DashboardShell>
  );
}
