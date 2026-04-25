import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Star,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  EyeOff,
} from "lucide-react";

const PAGE_SIZE = 25;

const RATING_FILTERS = [
  { value: "all", label: "All" },
  { value: "5", label: "5 stars" },
  { value: "4", label: "4 stars" },
  { value: "3", label: "3 stars" },
  { value: "2", label: "2 stars" },
  { value: "1", label: "1 star" },
] as const;

function Stars({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${
            i <= count ? "fill-amber-400 text-amber-400" : "text-gray-200"
          }`}
        />
      ))}
    </span>
  );
}

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string; stars?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const starFilter = params.stars ?? "all";
  const pageIndex = Math.max(0, Number(params.page ?? "0") || 0);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const adminDb = createAdminClient();

  const { data: adminProfile } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (adminProfile?.role !== "admin") redirect("/");

  // Aggregate counts across every review so the summary stays accurate
  // even while paginating.
  const [
    { count: totalReviews },
    { count: fiveStar },
    { count: fourStar },
    { count: threeStar },
    { count: twoStar },
    { count: oneStar },
    { count: hiddenReviews },
  ] = await Promise.all([
    adminDb.from("ratings").select("id", { count: "exact", head: true }),
    adminDb.from("ratings").select("id", { count: "exact", head: true }).eq("stars", 5),
    adminDb.from("ratings").select("id", { count: "exact", head: true }).eq("stars", 4),
    adminDb.from("ratings").select("id", { count: "exact", head: true }).eq("stars", 3),
    adminDb.from("ratings").select("id", { count: "exact", head: true }).eq("stars", 2),
    adminDb.from("ratings").select("id", { count: "exact", head: true }).eq("stars", 1),
    adminDb
      .from("ratings")
      .select("id", { count: "exact", head: true })
      .eq("is_visible", false),
  ]);

  const starSum =
    (fiveStar ?? 0) * 5 +
    (fourStar ?? 0) * 4 +
    (threeStar ?? 0) * 3 +
    (twoStar ?? 0) * 2 +
    (oneStar ?? 0) * 1;
  const avgRating = (totalReviews ?? 0) > 0 ? starSum / (totalReviews ?? 1) : 0;

  // Paged list with joins to customer + provider names.
  let reviewsQuery = adminDb
    .from("ratings")
    .select(
      `
      id, stars, review_text, provider_response, is_visible, created_at,
      users(full_name),
      providers(slug, users(full_name))
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (starFilter !== "all") {
    const n = Number(starFilter);
    if (n >= 1 && n <= 5) {
      reviewsQuery = reviewsQuery.eq("stars", n);
    }
  }

  const from = pageIndex * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data: reviews, count: filteredCount } = await reviewsQuery.range(
    from,
    to
  );

  const totalPages = Math.max(1, Math.ceil((filteredCount ?? 0) / PAGE_SIZE));
  const hasPrev = pageIndex > 0;
  const hasNext = pageIndex + 1 < totalPages;

  function pageHref(nextPage: number) {
    const sp = new URLSearchParams();
    if (starFilter !== "all") sp.set("stars", starFilter);
    if (nextPage > 0) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/admin/reviews?${qs}` : "/admin/reviews";
  }

  function filterHref(value: string) {
    const sp = new URLSearchParams();
    if (value !== "all") sp.set("stars", value);
    const qs = sp.toString();
    return qs ? `/admin/reviews?${qs}` : "/admin/reviews";
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
          Reviews
        </h1>
        <p className="mt-1 text-[13px] text-[#6B7280]">
          {totalReviews ?? 0} total across all providers
        </p>
      </div>

      {/* Summary */}
      <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium text-[#9CA3AF]">Total</p>
          <p className="mt-2 text-[28px] font-semibold tracking-tight text-[#1a2332]">
            {totalReviews ?? 0}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium text-[#9CA3AF]">Average rating</p>
          <div className="mt-2 flex items-center gap-2">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            <p className="text-[28px] font-semibold tracking-tight text-[#1a2332]">
              {avgRating > 0 ? avgRating.toFixed(2) : "—"}
            </p>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium text-[#9CA3AF]">With text</p>
          <p className="mt-2 text-[28px] font-semibold tracking-tight text-[#1a2332]">
            {(reviews ?? []).filter((r) => (r.review_text ?? "").trim().length > 0).length}
          </p>
          <p className="mt-1 text-[10px] text-[#9CA3AF]">on this page</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium text-[#9CA3AF]">Hidden</p>
          <p className="mt-2 text-[28px] font-semibold tracking-tight text-[#1a2332]">
            {hiddenReviews ?? 0}
          </p>
        </div>
      </div>

      {/* Star filter */}
      <div className="mt-6 flex items-center gap-1.5 overflow-x-auto pb-1">
        {RATING_FILTERS.map((f) => {
          const isActive = starFilter === f.value;
          return (
            <Link
              key={f.value}
              href={filterHref(f.value)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                isActive
                  ? "bg-[#1a2332] text-white"
                  : "text-[#9CA3AF] hover:text-[#6B7280]"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      {/* Review list */}
      <div className="mt-5 space-y-3">
        {(reviews ?? []).map((r) => {
          const customer = r.users as unknown as { full_name: string } | null;
          const providerNode = r.providers as unknown as {
            slug: string;
            users: { full_name: string } | null;
          } | null;
          const providerName = providerNode?.users?.full_name ?? "Unknown provider";
          const text = (r.review_text ?? "").trim();
          const response = (r.provider_response ?? "").trim();
          return (
            <div key={r.id} className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Stars count={r.stars} />
                    <span className="text-[13px] font-semibold text-[#1a2332]">
                      {customer?.full_name ?? "Anonymous"}
                    </span>
                    <span className="text-[11px] text-[#9CA3AF]">
                      →{" "}
                      {providerNode?.slug ? (
                        <a
                          href={`/providers/${providerNode.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#1a2332] transition-colors hover:text-[#1a2332]/70"
                        >
                          {providerName}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        providerName
                      )}
                    </span>
                    {!r.is_visible && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">
                        <EyeOff className="h-3 w-3" /> Hidden
                      </span>
                    )}
                  </div>

                  {text ? (
                    <p className="mt-3 text-[13px] leading-[1.7] text-[#1a2332]">
                      {text}
                    </p>
                  ) : (
                    <p className="mt-3 text-[12px] italic text-[#9CA3AF]">
                      No written review
                    </p>
                  )}

                  {response && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#FAFAFA] p-3">
                      <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
                      <p className="text-[12px] leading-[1.7] text-[#6B7280]">
                        <span className="font-semibold text-[#1a2332]">
                          Provider reply:{" "}
                        </span>
                        {response}
                      </p>
                    </div>
                  )}
                </div>

                <p className="shrink-0 text-[11px] text-[#9CA3AF]">
                  {new Date(r.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
          );
        })}

        {(!reviews || reviews.length === 0) && (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <p className="text-[14px] font-semibold text-[#1a2332]">No reviews</p>
            <p className="mt-1 text-[13px] text-[#6B7280]">
              {starFilter !== "all"
                ? `No reviews match the ${starFilter}-star filter`
                : "Nothing has been rated yet"}
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {(filteredCount ?? 0) > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between text-[12px] text-[#6B7280]">
          <p>
            Page {pageIndex + 1} of {totalPages} &middot; showing{" "}
            {reviews?.length ?? 0} of {filteredCount ?? 0}
          </p>
          <div className="flex gap-2">
            {hasPrev ? (
              <Link
                href={pageHref(pageIndex - 1)}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-[12px] font-medium text-[#1a2332] transition-colors hover:bg-gray-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </Link>
            ) : (
              <span className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-100 bg-white px-3 text-[12px] font-medium text-[#9CA3AF]">
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </span>
            )}
            {hasNext ? (
              <Link
                href={pageHref(pageIndex + 1)}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-[12px] font-medium text-[#1a2332] transition-colors hover:bg-gray-50"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-100 bg-white px-3 text-[12px] font-medium text-[#9CA3AF]">
                Next <ChevronRight className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
