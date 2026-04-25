"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";
import { rateLimit, AUTH_LIMITS, formatRetryAfter } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { suggestTags } from "@/lib/taxonomy/suggest-tags";
import { MAX_GROUP_NAME_LEN } from "@/lib/taxonomy/types";

const MIN_PRICE = 1;
const MAX_PRICE = 9999;
const MIN_DURATION = 5;
const MAX_DURATION = 480;
const MAX_NAME_LEN = 80;

type Result = { success: true; error?: undefined } | { success?: false; error: string };

type CtxOk = { providerId: string; error?: undefined };
type CtxErr = { providerId?: undefined; error: string };

async function requireProviderContext(): Promise<CtxOk | CtxErr> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const adminDb = createAdminClient();
  const { data: provider } = await adminDb
    .from("providers")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!provider) return { error: "No provider profile" };

  const ip = await getClientIp();
  const rl = await rateLimit(`svc|${provider.id}|${ip}`, AUTH_LIMITS.serviceMutation);
  if (!rl.ok) {
    return {
      error: `Too many service changes. Try again in ${formatRetryAfter(rl.retryAfterMs ?? 0)}.`,
    };
  }
  return { providerId: provider.id };
}

async function autoTagService(serviceId: string, name: string): Promise<void> {
  const adminDb = createAdminClient();
  const { data: tags } = await adminDb
    .from("service_tags")
    .select("id, slug, label, vertical, synonyms, sort_order, active")
    .eq("vertical", "hair")
    .eq("active", true);
  const suggested = suggestTags(
    name,
    (tags ?? []) as Parameters<typeof suggestTags>[1],
  );
  await adminDb.from("service_tag_assignments").delete().eq("service_id", serviceId);
  if (suggested.length > 0) {
    await adminDb.from("service_tag_assignments").insert(
      suggested.map((t) => ({ service_id: serviceId, tag_id: t.id })),
    );
  }
}

// ───────────────────────────────────────────────
// Categories (service_groups)
// ───────────────────────────────────────────────

export async function createCategory(name: string): Promise<Result & { id?: string }> {
  const ctx = await requireProviderContext();
  if (ctx.error) return { error: ctx.error };
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > MAX_GROUP_NAME_LEN) {
    return { error: `Category name must be 1–${MAX_GROUP_NAME_LEN} characters.` };
  }

  const adminDb = createAdminClient();
  const { data: existing } = await adminDb
    .from("service_groups")
    .select("id, name, sort_order")
    .eq("provider_id", ctx.providerId);

  const dupe = (existing ?? []).find(
    (g) => (g.name as string).toLowerCase() === trimmed.toLowerCase(),
  );
  if (dupe) return { success: true, id: dupe.id as string };

  const nextOrder = existing?.length ?? 0;
  const { data: created, error } = await adminDb
    .from("service_groups")
    .insert({ provider_id: ctx.providerId, name: trimmed, sort_order: nextOrder })
    .select("id")
    .single();
  if (error || !created) {
    console.error("createCategory failed:", error);
    return { error: "Couldn't create category." };
  }

  revalidatePath("/dashboard/services");
  return { success: true, id: created.id as string };
}

export async function renameCategory(id: string, name: string): Promise<Result> {
  const ctx = await requireProviderContext();
  if (ctx.error) return { error: ctx.error };
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > MAX_GROUP_NAME_LEN) {
    return { error: `Category name must be 1–${MAX_GROUP_NAME_LEN} characters.` };
  }

  const adminDb = createAdminClient();
  const { error } = await adminDb
    .from("service_groups")
    .update({ name: trimmed })
    .eq("id", id)
    .eq("provider_id", ctx.providerId);
  if (error) {
    console.error("renameCategory failed:", error);
    return { error: "Couldn't rename. Maybe you already have a category with that name?" };
  }
  revalidatePath("/dashboard/services");
  return { success: true };
}

export async function deleteCategory(id: string): Promise<Result> {
  const ctx = await requireProviderContext();
  if (ctx.error) return { error: ctx.error };

  const adminDb = createAdminClient();
  await adminDb
    .from("provider_services")
    .delete()
    .eq("group_id", id)
    .eq("provider_id", ctx.providerId);

  const { error } = await adminDb
    .from("service_groups")
    .delete()
    .eq("id", id)
    .eq("provider_id", ctx.providerId);
  if (error) {
    console.error("deleteCategory failed:", error);
    return { error: "Couldn't delete category." };
  }
  revalidatePath("/dashboard/services");
  return { success: true };
}

// ───────────────────────────────────────────────
// Subcategories (provider_services)
// ───────────────────────────────────────────────

interface SubcategoryInput {
  categoryId: string | null;
  name: string;
  price: number;
  durationMins: number;
  description?: string | null;
  homeVisitAvailable?: boolean;
}

function validateSubcategory(input: SubcategoryInput): string | null {
  const name = input.name.trim();
  if (!name) return "Give the service a name.";
  if (name.length > MAX_NAME_LEN) return `Name must be ${MAX_NAME_LEN} characters or fewer.`;
  if (!Number.isFinite(input.price) || input.price < MIN_PRICE || input.price > MAX_PRICE)
    return `Price must be between $${MIN_PRICE} and $${MAX_PRICE}.`;
  if (
    !Number.isFinite(input.durationMins) ||
    !Number.isInteger(input.durationMins) ||
    input.durationMins < MIN_DURATION ||
    input.durationMins > MAX_DURATION
  )
    return `Duration must be between ${MIN_DURATION} and ${MAX_DURATION} minutes.`;
  return null;
}

export async function createSubcategory(
  input: SubcategoryInput,
): Promise<Result & { id?: string }> {
  const ctx = await requireProviderContext();
  if (ctx.error) return { error: ctx.error };
  const err = validateSubcategory(input);
  if (err) return { error: err };

  const adminDb = createAdminClient();

  // If a categoryId is provided, verify it belongs to this provider.
  if (input.categoryId) {
    const { data: group } = await adminDb
      .from("service_groups")
      .select("id")
      .eq("id", input.categoryId)
      .eq("provider_id", ctx.providerId)
      .maybeSingle();
    if (!group) return { error: "Category not found." };
  }

  const { data: created, error } = await adminDb
    .from("provider_services")
    .insert({
      provider_id: ctx.providerId,
      group_id: input.categoryId,
      custom_name: input.name.trim(),
      description: input.description?.trim() || null,
      price: Math.round(input.price * 100) / 100,
      duration_mins: input.durationMins,
      home_visit_available: input.homeVisitAvailable ?? false,
    })
    .select("id")
    .single();
  if (error || !created) {
    console.error("createSubcategory failed:", error);
    return { error: "Couldn't add it. Try again." };
  }

  await autoTagService(created.id as string, input.name);

  revalidatePath("/dashboard/services");
  return { success: true, id: created.id as string };
}

export async function updateSubcategory(
  id: string,
  input: Omit<SubcategoryInput, "categoryId">,
): Promise<Result> {
  const ctx = await requireProviderContext();
  if (ctx.error) return { error: ctx.error };
  const err = validateSubcategory({ categoryId: "x", ...input });
  if (err) return { error: err };

  const adminDb = createAdminClient();
  const { error } = await adminDb
    .from("provider_services")
    .update({
      custom_name: input.name.trim(),
      description: input.description?.trim() || null,
      price: Math.round(input.price * 100) / 100,
      duration_mins: input.durationMins,
      home_visit_available: input.homeVisitAvailable ?? false,
    })
    .eq("id", id)
    .eq("provider_id", ctx.providerId);
  if (error) {
    console.error("updateSubcategory failed:", error);
    return { error: "Couldn't save changes." };
  }

  await autoTagService(id, input.name);

  revalidatePath("/dashboard/services");
  return { success: true };
}

export async function deleteSubcategory(id: string): Promise<Result> {
  const ctx = await requireProviderContext();
  if (ctx.error) return { error: ctx.error };

  const adminDb = createAdminClient();

  // Check if any bookings reference this service — bookings.service_id has
  // ON DELETE RESTRICT, so a hard delete would fail at the DB level.
  const { count: bookingCount } = await adminDb
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("service_id", id);

  if ((bookingCount ?? 0) > 0) {
    // Soft-delete: deactivate the service so it stops showing up in the menu
    // but existing booking history is preserved.
    const { error: updateErr } = await adminDb
      .from("provider_services")
      .update({ is_active: false })
      .eq("id", id)
      .eq("provider_id", ctx.providerId);
    if (updateErr) {
      console.error("deleteSubcategory soft-delete failed:", updateErr);
      return { error: "Couldn't remove the service. Please try again." };
    }
    revalidatePath("/dashboard/services");
    return { success: true };
  }

  // No bookings — safe to hard-delete.
  const { error } = await adminDb
    .from("provider_services")
    .delete()
    .eq("id", id)
    .eq("provider_id", ctx.providerId);
  if (error) {
    console.error("deleteSubcategory failed:", error);
    return { error: "Couldn't delete. Please try again." };
  }
  revalidatePath("/dashboard/services");
  return { success: true };
}
