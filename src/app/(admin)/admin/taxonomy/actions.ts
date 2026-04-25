"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import { AUTH_LIMITS, formatRetryAfter, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

type Result = { success: true; error?: undefined } | { success?: false; error: string };

async function requireAdmin(): Promise<{ userId: string } | Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const adminDb = createAdminClient();
  const { data: dbUser } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (dbUser?.role !== "admin") return { error: "Unauthorized" };

  const ip = await getClientIp();
  const rl = await rateLimit(`admin_taxonomy|${user.id}|${ip}`, AUTH_LIMITS.adminAction);
  if (!rl.ok) {
    return {
      error: `Too many admin actions. Try again in ${formatRetryAfter(rl.retryAfterMs ?? 0)}.`,
    };
  }

  return { userId: user.id };
}

function slugify(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function parseSynonyms(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export async function createTag(formData: FormData): Promise<Result> {
  const auth = await requireAdmin();
  if ("error" in auth) return auth;

  const label = ((formData.get("label") as string | null) ?? "").trim();
  const vertical = ((formData.get("vertical") as string | null) ?? "hair").trim();
  const synonymsRaw = ((formData.get("synonyms") as string | null) ?? "").trim();
  const sortOrder = Number(formData.get("sort_order") ?? 0);

  if (!label || label.length > 60) {
    return { error: "Label is required (max 60 chars)." };
  }

  const slug = slugify(label);
  if (!slug) return { error: "Label must contain letters or numbers." };

  const adminDb = createAdminClient();
  const { error } = await adminDb.from("service_tags").insert({
    slug,
    label,
    vertical: vertical || "hair",
    synonyms: parseSynonyms(synonymsRaw),
    sort_order: Number.isFinite(sortOrder) ? Math.max(0, Math.min(9999, sortOrder)) : 0,
    active: true,
  });
  if (error) {
    if (error.code === "23505") return { error: `A tag with slug "${slug}" already exists.` };
    console.error("createTag failed:", error);
    return { error: "Couldn't create tag." };
  }

  revalidatePath("/admin/taxonomy");
  return { success: true };
}

export async function updateTag(formData: FormData): Promise<Result> {
  const auth = await requireAdmin();
  if ("error" in auth) return auth;

  const id = ((formData.get("id") as string | null) ?? "").trim();
  const label = ((formData.get("label") as string | null) ?? "").trim();
  const synonymsRaw = ((formData.get("synonyms") as string | null) ?? "").trim();
  const sortOrder = Number(formData.get("sort_order") ?? 0);

  if (!id) return { error: "Missing tag id." };
  if (!label || label.length > 60) return { error: "Label is required (max 60 chars)." };

  const adminDb = createAdminClient();
  const { error } = await adminDb
    .from("service_tags")
    .update({
      label,
      synonyms: parseSynonyms(synonymsRaw),
      sort_order: Number.isFinite(sortOrder) ? Math.max(0, Math.min(9999, sortOrder)) : 0,
    })
    .eq("id", id);
  if (error) {
    console.error("updateTag failed:", error);
    return { error: "Couldn't save." };
  }

  revalidatePath("/admin/taxonomy");
  return { success: true };
}

export async function toggleTagActive(id: string, active: boolean): Promise<Result> {
  const auth = await requireAdmin();
  if ("error" in auth) return auth;

  const adminDb = createAdminClient();
  const { error } = await adminDb.from("service_tags").update({ active }).eq("id", id);
  if (error) {
    console.error("toggleTagActive failed:", error);
    return { error: "Couldn't toggle." };
  }
  revalidatePath("/admin/taxonomy");
  return { success: true };
}
