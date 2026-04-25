import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import ReviewsClient from "./reviews-client";
import { getProviderHomePath } from "@/lib/provider-flow";

export const metadata = { title: "Reviews" };

export default async function ReviewsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const adminDb = createAdminClient();

  const { data: provider } = await adminDb
    .from("providers")
    .select("id, status")
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");
  if (provider.status !== "approved") redirect(getProviderHomePath(provider.status));

  // Cap at 100 most recent reviews. Providers with more than that are a
  // nice problem to have; when it happens we can add a "load older" flow.
  const { data: ratings } = await adminDb
    .from("ratings")
    .select(
      `
      id, stars, review_text, provider_response, created_at, is_visible,
      users(full_name, avatar_url)
    `
    )
    .eq("provider_id", provider.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <ReviewsClient
      ratings={(ratings ?? []) as unknown as Parameters<typeof ReviewsClient>[0]["ratings"]}
    />
  );
}
