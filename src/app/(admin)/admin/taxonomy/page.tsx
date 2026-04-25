import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import TaxonomyClient from "./taxonomy-client";

export default async function AdminTaxonomyPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();
  const { data: dbUser } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (dbUser?.role !== "admin") redirect("/");

  const { data: tags } = await adminDb
    .from("service_tags")
    .select("id, slug, label, vertical, synonyms, sort_order, active")
    .order("vertical")
    .order("sort_order");

  const { data: counts } = await adminDb
    .from("service_tag_assignments")
    .select("tag_id");

  const assignmentsByTag = new Map<string, number>();
  for (const row of counts ?? []) {
    const k = row.tag_id as string;
    assignmentsByTag.set(k, (assignmentsByTag.get(k) ?? 0) + 1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
          Service taxonomy
        </h1>
        <p className="mt-1 text-[13px] text-[#6B7280]">
          Curate the global tag list customers use to search and filter. Providers pick from this
          list when they add a service.
        </p>
      </div>

      <TaxonomyClient
        tags={(tags ?? []) as unknown as Parameters<typeof TaxonomyClient>[0]["tags"]}
        assignmentCounts={Object.fromEntries(assignmentsByTag)}
      />
    </div>
  );
}
