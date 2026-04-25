import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import ProfileEditorClient, { type ProfileSection } from "./profile-editor-client";

const SECTION_COPY: Record<ProfileSection, { title: string; description: string }> = {
  basics: {
    title: "Basics",
    description: "Your name, bio, specialties, and experience.",
  },
  photos: {
    title: "Photos",
    description: "Profile photo, cover image, and work samples.",
  },
  location: {
    title: "Where you work",
    description: "Your salon address, home-visit settings, and service area.",
  },
};

export default async function ProfilePageBody({ section }: { section?: ProfileSection }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();

  const { data: userProfile } = await adminDb
    .from("users")
    .select("full_name, email, phone, avatar_url")
    .eq("id", user.id)
    .single();

  const { data: provider } = await adminDb
    .from("providers")
    .select(
      `*, provider_specialties(specialty), portfolio_photos(id, storage_url, category, sort_order)`,
    )
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");

  const copy = section ? SECTION_COPY[section] : null;

  return (
    <div className="space-y-6">
      {section && (
        <Link
          href="/dashboard/profile"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to profile
        </Link>
      )}

      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-gray-900 sm:text-3xl">
          {copy?.title ?? "Profile"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {copy?.description ?? "Keep your public profile fresh and complete."}
        </p>
      </div>

      <ProfileEditorClient
        user={userProfile as unknown as Parameters<typeof ProfileEditorClient>[0]["user"]}
        provider={provider as unknown as Parameters<typeof ProfileEditorClient>[0]["provider"]}
        isSetup={false}
        section={section}
      />
    </div>
  );
}
