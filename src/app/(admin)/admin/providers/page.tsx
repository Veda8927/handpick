import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Briefcase,
  Mail,
  Phone,
  Star,
  Search,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Shield,
  Ban,
  Clock,
} from "lucide-react";

const PAGE_SIZE = 25;

const STATUS_STYLES: Record<string, string> = {
  approved: "border-emerald-200/60 bg-emerald-50 text-emerald-700",
  pending: "border-amber-200/60 bg-amber-50 text-amber-700",
  needs_revision: "border-amber-200/60 bg-amber-50 text-amber-700",
  draft: "border-gray-200/60 bg-gray-50 text-[#6B7280]",
  rejected: "border-red-200/60 bg-red-50 text-red-600",
  suspended: "border-red-200/60 bg-red-50 text-red-600",
};

const STATUS_LABELS: Record<string, string> = {
  approved: "Approved",
  pending: "Pending review",
  needs_revision: "Needs changes",
  draft: "Draft",
  rejected: "Rejected",
  suspended: "Suspended",
};

const STATUS_FILTERS = [
  "all",
  "approved",
  "pending",
  "needs_revision",
  "suspended",
  "rejected",
] as const;

export default async function AdminProvidersPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; page?: string; status?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const query = (params.q ?? "").trim();
  const statusFilter = params.status ?? "all";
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

  // Build the provider list query. We join the user row for name/email
  // and do an ilike search on the nested user's name and email via or().
  let providersQuery = adminDb
    .from("providers")
    .select(
      `
      id, slug, status, avg_rating, review_count, salon_neighbourhood,
      cancellation_strikes, satisfaction_guarantee_active, created_at,
      users!inner(full_name, email, phone)
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (statusFilter !== "all") {
    providersQuery = providersQuery.eq("status", statusFilter);
  }

  if (query) {
    const pattern = `%${query.replace(/[%_]/g, "\\$&")}%`;
    // PostgREST lets us filter on joined table columns via or()
    providersQuery = providersQuery.or(
      `full_name.ilike.${pattern},email.ilike.${pattern}`,
      { referencedTable: "users" }
    );
  }

  const from = pageIndex * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data: providers, count: totalProviders } = await providersQuery.range(
    from,
    to
  );

  const totalPages = Math.max(1, Math.ceil((totalProviders ?? 0) / PAGE_SIZE));
  const hasPrev = pageIndex > 0;
  const hasNext = pageIndex + 1 < totalPages;

  function pageHref(nextPage: number) {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (statusFilter !== "all") sp.set("status", statusFilter);
    if (nextPage > 0) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/admin/providers?${qs}` : "/admin/providers";
  }

  function statusHref(status: string) {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (status !== "all") sp.set("status", status);
    const qs = sp.toString();
    return qs ? `/admin/providers?${qs}` : "/admin/providers";
  }

  const approvedCount = (providers ?? []).filter(
    (p) => p.status === "approved"
  ).length;
  const pendingCount = (providers ?? []).filter(
    (p) => p.status === "pending"
  ).length;
  const suspendedCount = (providers ?? []).filter(
    (p) => p.status === "suspended"
  ).length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
          Providers
        </h1>
        <p className="mt-1 text-[13px] text-[#6B7280]">
          {totalProviders ?? 0} total
          {query ? ` matching "${query}"` : ""}
          {statusFilter !== "all" ? ` · ${STATUS_LABELS[statusFilter] ?? statusFilter}` : ""}
        </p>
      </div>

      {/* Search + status filter */}
      <form method="get" action="/admin/providers" className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            name="q"
            defaultValue={query}
            placeholder="Search by name or email"
            className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-[13px] text-[#1a2332] placeholder:text-[#9CA3AF] focus:border-[#1a2332]/20 focus:outline-none"
          />
        </div>
        {statusFilter !== "all" && (
          <input type="hidden" name="status" value={statusFilter} />
        )}
        <button
          type="submit"
          className="h-11 rounded-xl bg-[#1a2332] px-5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90"
        >
          Search
        </button>
        {(query || statusFilter !== "all") && (
          <Link
            href="/admin/providers"
            className="inline-flex h-11 items-center rounded-xl border border-gray-200 bg-white px-4 text-[12px] font-medium text-[#1a2332] transition-colors hover:bg-gray-50"
          >
            Clear
          </Link>
        )}
      </form>

      {/* Status filter pills */}
      <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
        {STATUS_FILTERS.map((s) => {
          const isActive = statusFilter === s;
          return (
            <Link
              key={s}
              href={statusHref(s)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                isActive
                  ? "bg-[#1a2332] text-white"
                  : "text-[#9CA3AF] hover:text-[#6B7280]"
              }`}
            >
              {s === "all" ? "All" : STATUS_LABELS[s] ?? s.replace(/_/g, " ")}
            </Link>
          );
        })}
      </div>

      {/* Summary tiles (filtered page) */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: query || statusFilter !== "all" ? "On this page" : "Total", value: totalProviders ?? 0, icon: Briefcase },
          { label: "Approved", value: approvedCount, icon: Shield },
          { label: "Pending", value: pendingCount, icon: Clock },
          { label: "Suspended", value: suspendedCount, icon: Ban },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-[#9CA3AF]">{stat.label}</p>
                <Icon className="h-4 w-4 text-[#1a2332]/15" />
              </div>
              <p className="mt-2 text-[28px] font-semibold tracking-tight text-[#1a2332]">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Provider table */}
      <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/80">
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Provider
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Contact
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Rating
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Status
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Joined
                </th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {(providers ?? []).map((provider, index) => {
                const providerUser = provider.users as unknown as {
                  full_name: string;
                  email: string;
                  phone: string | null;
                } | null;
                const statusStyle =
                  STATUS_STYLES[provider.status] ?? STATUS_STYLES.draft;
                const statusLabel =
                  STATUS_LABELS[provider.status] ?? provider.status;
                return (
                  <tr
                    key={provider.id}
                    className={`border-b border-gray-50 transition-colors hover:bg-gray-50/60 ${
                      index % 2 === 1 ? "bg-gray-50/40" : ""
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1a2332]/5">
                          <span className="text-[11px] font-semibold text-[#1a2332]/40">
                            {(providerUser?.full_name ?? "P").charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-[#1a2332]">
                            {providerUser?.full_name ?? "Unknown"}
                          </p>
                          {provider.salon_neighbourhood && (
                            <p className="truncate text-[11px] text-[#9CA3AF]">
                              {provider.salon_neighbourhood}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="space-y-0.5 text-[12px] text-[#6B7280]">
                        <div className="flex items-center gap-1 truncate">
                          <Mail className="h-3 w-3 shrink-0" />
                          <span className="truncate">{providerUser?.email}</span>
                        </div>
                        {providerUser?.phone && (
                          <div className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {providerUser.phone}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {provider.avg_rating != null ? (
                        <div className="flex items-center gap-1 text-[13px]">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          <span className="font-medium text-[#1a2332]">
                            {Number(provider.avg_rating).toFixed(1)}
                          </span>
                          <span className="text-[#9CA3AF]">
                            ({provider.review_count})
                          </span>
                        </div>
                      ) : (
                        <span className="text-[12px] text-[#9CA3AF]">No reviews</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${statusStyle}`}
                      >
                        {statusLabel}
                      </span>
                      {provider.cancellation_strikes > 0 && (
                        <p className="mt-1 text-[10px] text-red-500">
                          {provider.cancellation_strikes} strike
                          {provider.cancellation_strikes === 1 ? "" : "s"}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-[12px] text-[#9CA3AF]">
                      {new Date(provider.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {provider.status === "approved" && (
                        <a
                          href={`/providers/${provider.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1a2332] transition-colors hover:text-[#1a2332]/70"
                        >
                          <ExternalLink className="h-3 w-3" />
                          View
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}

              {(!providers || providers.length === 0) && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-[13px] text-[#9CA3AF]"
                  >
                    {query || statusFilter !== "all"
                      ? "No providers match those filters"
                      : "No providers yet"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {(totalProviders ?? 0) > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between text-[12px] text-[#6B7280]">
          <p>
            Page {pageIndex + 1} of {totalPages} &middot; showing{" "}
            {providers?.length ?? 0} of {totalProviders ?? 0}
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
