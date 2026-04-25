"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import type { SpecialtyType } from "@/lib/types/database";
import {
  formatCoverPhotoPersistenceError,
  normalizePortfolioCategory,
} from "./upload-helpers";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

type ProviderUpdate = {
  bio?: string | null;
  years_experience?: number | null;
  instagram_url?: string | null;
  salon_address_full?: string | null;
  salon_neighbourhood?: string | null;
  salon_lat?: number | null;
  salon_lng?: number | null;
  home_visits_enabled?: boolean;
  home_visit_radius_miles?: number | null;
  home_visit_surcharge?: number | null;
  parking_note?: string | null;
};

type UserUpdate = {
  full_name?: string;
  first_name?: string;
  last_name?: string;
  phone?: string | null;
};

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

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  const providerUpdate: ProviderUpdate = {};
  const userUpdate: UserUpdate = {};

  if (formData.has("first_name") || formData.has("last_name")) {
    const firstName = ((formData.get("first_name") as string) || "").trim();
    const lastName = ((formData.get("last_name") as string) || "").trim();
    userUpdate.full_name = `${firstName} ${lastName}`.trim();
    userUpdate.first_name = firstName;
    userUpdate.last_name = lastName;
  }

  if (formData.has("phone")) {
    userUpdate.phone = ((formData.get("phone") as string) || "").trim() || null;
  }

  if (formData.has("bio")) {
    providerUpdate.bio = ((formData.get("bio") as string) || "").trim() || null;
  }

  if (formData.has("instagram_url")) {
    providerUpdate.instagram_url =
      ((formData.get("instagram_url") as string) || "").trim() || null;
  }

  if (formData.has("years_experience")) {
    providerUpdate.years_experience = formData.get("years_experience")
      ? Number(formData.get("years_experience"))
      : null;
  }

  if (formData.has("salon_address")) {
    providerUpdate.salon_address_full =
      ((formData.get("salon_address") as string) || "").trim() || null;
    providerUpdate.salon_neighbourhood =
      ((formData.get("salon_neighbourhood") as string) || "").trim() || null;
    providerUpdate.salon_lat = formData.get("salon_lat")
      ? Number(formData.get("salon_lat"))
      : null;
    providerUpdate.salon_lng = formData.get("salon_lng")
      ? Number(formData.get("salon_lng"))
      : null;
  }

  if (formData.has("location_optional_present")) {
    const homeVisitsEnabled = formData.get("home_visits") === "on";
    providerUpdate.parking_note =
      ((formData.get("parking_note") as string) || "").trim() || null;
    providerUpdate.home_visits_enabled = homeVisitsEnabled;
    providerUpdate.home_visit_radius_miles =
      homeVisitsEnabled && formData.get("home_visit_radius")
        ? Number(formData.get("home_visit_radius"))
        : null;
    providerUpdate.home_visit_surcharge =
      homeVisitsEnabled && formData.get("home_visit_surcharge")
        ? Number(formData.get("home_visit_surcharge"))
        : null;
  }

  // Update user record (try with first/last name columns; fall back if migration not applied)
  if (Object.keys(userUpdate).length > 0) {
    let userError;
    const { error: fullErr } = await adminDb
      .from("users")
      .update(userUpdate)
      .eq("id", user.id);

    if (fullErr?.message?.includes("first_name") || fullErr?.message?.includes("last_name")) {
      const fallbackUpdate: UserUpdate = {
        full_name: userUpdate.full_name,
        phone: userUpdate.phone,
      };
      if (fallbackUpdate.phone === undefined) delete fallbackUpdate.phone;
      const { error: fallbackErr } = await adminDb
        .from("users")
        .update(fallbackUpdate)
        .eq("id", user.id);
      userError = fallbackErr;
    } else {
      userError = fullErr;
    }

    if (userError) {
      console.error("updateProfile user update failed:", userError);
      return { error: "Something went wrong. Please try again." };
    }
  }

  // Update provider record
  if (Object.keys(providerUpdate).length > 0) {
    const { error: providerError } = await adminDb
      .from("providers")
      .update(providerUpdate)
      .eq("id", provider.id);

    if (providerError) {
      console.error("updateProfile provider update failed:", providerError);
      return { error: "Something went wrong. Please try again." };
    }
  }

  // Update specialties
  const shouldUpdateSpecialties = formData.has("specialties_present");
  const specialties = (formData.getAll("specialties") as SpecialtyType[]).filter(Boolean);

  if (shouldUpdateSpecialties) {
    await adminDb
      .from("provider_specialties")
      .delete()
      .eq("provider_id", provider.id);

    if (specialties.length > 0) {
      await adminDb.from("provider_specialties").insert(
        specialties.map((s) => ({ provider_id: provider.id, specialty: s }))
      );
    }
  }

  revalidatePath("/dashboard/profile");
  return { success: true };
}

export async function uploadProfilePhoto(formData: FormData) {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  const file = formData.get("photo") as File;
  if (!file || file.size === 0) return { error: "No file selected" };

  const validation = validateImageFile(file);
  if (!validation.valid) return { error: validation.error };

  const fileExt = file.name.split(".").pop() || "jpg";
  const filePath = `providers/${provider.id}/avatar-${Date.now()}.${fileExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await adminDb.storage
    .from("avatars")
    .upload(filePath, buffer, { upsert: true, contentType: file.type || "image/jpeg" });

  if (uploadError) {
    console.error("[uploadProfilePhoto] error:", uploadError);
    return { error: "Something went wrong. Please try again." };
  }

  const {
    data: { publicUrl },
  } = adminDb.storage.from("avatars").getPublicUrl(filePath);

  await adminDb
    .from("users")
    .update({ avatar_url: publicUrl })
    .eq("id", user.id);

  revalidatePath("/dashboard/profile");
  return { success: true };
}

export async function addPortfolioPhoto(formData: FormData) {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  const files = formData.getAll("photos") as File[];
  const category = normalizePortfolioCategory(formData.get("category"));
  const validFiles = files.filter(
    (f) => f.size > 0 && f.type.startsWith("image/")
  );

  if (validFiles.length === 0) {
    return { error: "No valid images selected" };
  }

  // Validate each file for size and type
  for (const f of validFiles) {
    const validation = validateImageFile(f);
    if (!validation.valid) return { error: validation.error };
  }

  // Query current max sort_order to avoid collisions
  const { data: existingPhotos } = await adminDb
    .from("portfolio_photos")
    .select("sort_order")
    .eq("provider_id", provider.id)
    .order("sort_order", { ascending: false })
    .limit(1);

  const startOrder = (existingPhotos?.[0]?.sort_order ?? -1) + 1;

  const errors: string[] = [];

  for (let i = 0; i < validFiles.length; i++) {
    const file = validFiles[i];
    const fileExt = file.name.split(".").pop() || "jpg";
    const filePath = `providers/${provider.id}/portfolio/${Date.now()}-${i}.${fileExt}`;

    // Convert File to Buffer for reliable server-side upload
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await adminDb.storage
      .from("portfolio")
      .upload(filePath, buffer, {
        contentType: file.type || "image/jpeg",
      });

    if (uploadError) {
      console.error("[addPortfolioPhoto] upload error:", uploadError.message);
      errors.push(uploadError.message);
    } else {
      const {
        data: { publicUrl },
      } = adminDb.storage.from("portfolio").getPublicUrl(filePath);

      const { error: insertError } = await adminDb.from("portfolio_photos").insert({
        provider_id: provider.id,
        storage_url: publicUrl,
        category,
        sort_order: startOrder + i,
      });

      if (insertError) {
        console.error("[addPortfolioPhoto] insert error:", insertError.message);
        errors.push(insertError.message);

        const { error: cleanupError } = await adminDb.storage
          .from("portfolio")
          .remove([filePath]);

        if (cleanupError) {
          console.error(
            "[addPortfolioPhoto] cleanup error:",
            cleanupError.message
          );
        }
      }
    }
  }

  revalidatePath("/dashboard/profile");
  if (errors.length > 0) return { error: "Something went wrong. Please try again." };
  return { success: true };
}

export async function removeProfilePhoto() {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  await adminDb
    .from("users")
    .update({ avatar_url: null })
    .eq("id", user.id);

  revalidatePath("/dashboard/profile");
  return { success: true };
}

export async function uploadCoverPhoto(formData: FormData) {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  const file = formData.get("photo") as File;
  if (!file || file.size === 0) return { error: "No file selected" };

  const validation = validateImageFile(file);
  if (!validation.valid) return { error: validation.error };

  const fileExt = file.name.split(".").pop() || "jpg";
  const filePath = `providers/${provider.id}/cover-${Date.now()}.${fileExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await adminDb.storage
    .from("portfolio")
    .upload(filePath, buffer, { upsert: true, contentType: file.type || "image/jpeg" });

  if (uploadError) {
    console.error("[uploadCoverPhoto] error:", uploadError);
    return { error: "Something went wrong. Please try again." };
  }

  const {
    data: { publicUrl },
  } = adminDb.storage.from("portfolio").getPublicUrl(filePath);

  // cover_url column may not exist if migration 00005 hasn't been applied yet
  const { error: updateErr } = await adminDb
    .from("providers")
    .update({ cover_url: publicUrl })
    .eq("id", provider.id);

  if (updateErr) {
    console.warn("[uploadCoverPhoto] provider update error:", updateErr.message);

    const { error: cleanupError } = await adminDb.storage
      .from("portfolio")
      .remove([filePath]);

    if (cleanupError) {
      console.error("[uploadCoverPhoto] cleanup error:", cleanupError.message);
    }

    return { error: formatCoverPhotoPersistenceError(updateErr.message) };
  }

  revalidatePath("/dashboard/profile");
  return { success: true, url: publicUrl };
}

export async function removeCoverPhoto() {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  await adminDb
    .from("providers")
    .update({ cover_url: null })
    .eq("id", provider.id);

  revalidatePath("/dashboard/profile");
  return { success: true };
}

export async function deletePortfolioPhoto(photoId: string) {
  const supabase = await createClient();
  const adminDb = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  const { error } = await adminDb
    .from("portfolio_photos")
    .delete()
    .eq("id", photoId)
    .eq("provider_id", provider.id);

  if (error) {
    console.error("deletePortfolioPhoto failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  revalidatePath("/dashboard/profile");
  return { success: true };
}
