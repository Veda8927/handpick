import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import AccountSettingsClient from "./settings-client";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account/settings");

  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from("users")
    .select("role, full_name, first_name, last_name, email, phone, notify_booking_confirmation, notify_review_reminder")
    .eq("id", user.id)
    .single();

  const authEmail = user.email ?? "";
  if (authEmail && profile?.email !== authEmail) {
    await adminDb
      .from("users")
      .update({ email: authEmail })
      .eq("id", user.id);
  }

  const metadataName =
    ((user.user_metadata?.full_name as string | undefined) ??
      (user.user_metadata?.name as string | undefined) ??
      "")
      .trim();
  const fullName = profile?.full_name?.trim() || metadataName;
  const fallbackParts = fullName.split(/\s+/).filter(Boolean);
  const firstName = profile?.first_name?.trim() || fallbackParts[0] || "";
  const lastName = profile?.last_name?.trim() || fallbackParts.slice(1).join(" ");

  const params = await searchParams;

  return (
    <AccountSettingsClient
      role={profile?.role ?? "customer"}
      firstName={firstName}
      lastName={lastName}
      email={authEmail || profile?.email || ""}
      pendingEmail={user.new_email ?? ""}
      phone={profile?.phone ?? ""}
      notifyBookingConfirmation={profile?.notify_booking_confirmation ?? true}
      notifyReviewReminder={profile?.notify_review_reminder ?? true}
      error={params.error}
      message={params.message}
    />
  );
}
