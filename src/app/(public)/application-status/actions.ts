"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `File "${file.name}" exceeds the 5MB size limit` };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `File "${file.name}" has an unsupported type "${file.type}". Allowed: JPEG, PNG, WebP, GIF`,
    };
  }
  return { valid: true };
}

/** Upload validated photos to storage and insert portfolio_photos rows. */
async function uploadPortfolioPhotos(
  adminDb: ReturnType<typeof createAdminClient>,
  providerId: string,
  photos: File[],
): Promise<{ error?: string }> {
  const validPhotos = photos.filter((f) => f.size > 0);

  for (const f of validPhotos) {
    const validation = validateImageFile(f);
    if (!validation.valid) return { error: validation.error };
  }

  for (const photo of validPhotos) {
    const ext = photo.name.split(".").pop() ?? "jpg";
    const path = `providers/${providerId}/portfolio/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await adminDb.storage
      .from("portfolio")
      .upload(path, photo, { contentType: photo.type });

    if (!uploadError) {
      const { data: urlData } = adminDb.storage.from("portfolio").getPublicUrl(path);
      const maxSort = await adminDb
        .from("portfolio_photos")
        .select("sort_order")
        .eq("provider_id", providerId)
        .order("sort_order", { ascending: false })
        .limit(1);

      const nextSort = ((maxSort.data?.[0]?.sort_order ?? 0) as number) + 1;

      await adminDb.from("portfolio_photos").insert({
        provider_id: providerId,
        storage_url: urlData.publicUrl,
        category: "other",
        sort_order: nextSort,
      });
    }
  }

  return {};
}

/**
 * Combined save + resubmit action.
 * Saves any profile edits (bio, new photos) AND resets status to pending.
 */
export async function saveAndResubmit(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();

  const { data: provider } = await adminDb
    .from("providers")
    .select("id, status")
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");
  if (provider.status === "approved") redirect("/dashboard");

  // Update bio if provided
  const bio = formData.get("bio") as string;
  if (bio !== null) {
    await adminDb
      .from("providers")
      .update({ bio: bio.slice(0, 300) })
      .eq("id", provider.id);
  }

  // Handle new portfolio photos
  const photos = formData.getAll("new_photos") as File[];
  const uploadResult = await uploadPortfolioPhotos(adminDb, provider.id, photos);
  if (uploadResult.error) return { error: uploadResult.error };

  // Reset status to pending and clear admin notes
  await adminDb
    .from("providers")
    .update({ status: "pending", admin_notes: null })
    .eq("id", provider.id);

  revalidatePath("/application-status");
  revalidatePath("/admin/approvals");
  redirect("/application-status");
}

/**
 * Save profile changes without resubmitting (just save bio/photos).
 */
export async function updateProviderProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");

  const bio = formData.get("bio") as string;
  if (bio !== null) {
    await adminDb
      .from("providers")
      .update({ bio: bio.slice(0, 300) })
      .eq("id", provider.id);
  }

  // Handle new portfolio photos - use same bucket as join form
  const photos = formData.getAll("new_photos") as File[];
  const uploadResult = await uploadPortfolioPhotos(adminDb, provider.id, photos);
  if (uploadResult.error) return { error: uploadResult.error };

  revalidatePath("/application-status");
  return { success: true };
}
