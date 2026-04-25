import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { redirect } from "next/navigation";
import Link from "next/link";
import { User, Mail, Phone, CalendarDays, Star, AlertTriangle, Ban, Shield, Search, ChevronLeft, ChevronRight } from "lucide-react";

const PAGE_SIZE = 20;

const STATUS_COLORS: Record<string, string> = {
  active: "border-emerald-200/60 bg-emerald-50 text-emerald-700",
  deactivated: "border-red-200/60 bg-red-50 text-red-600",
  deletion_pending: "border-amber-200/60 bg-amber-50 text-amber-700",
};

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; page?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const query = (params.q ?? "").trim();
  const pageIndex = Math.max(0, Number(params.page ?? "0") || 0);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const adminDb = createAdminClient();

  // Verify admin role
  const { data: adminProfile } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (adminProfile?.role !== "admin") redirect("/");

  // Fetch customers (with optional name/email search and pagination)
  let customersQuery = adminDb
    .from("users")
    .select(
      "id, email, full_name, phone, role, is_active, created_at, deactivated_at, marked_for_deletion_at",
      { count: "exact" }
    )
    .eq("role", "customer")
    .order("created_at", { ascending: false });

  if (query) {
    const pattern = `%${query.replace(/[%_]/g, "\\$&")}%`;
    customersQuery = customersQuery.or(
      `full_name.ilike.${pattern},email.ilike.${pattern}`
    );
  }

  const from = pageIndex * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data: customers, count: totalCustomers } = await customersQuery.range(
    from,
    to
  );

  const totalPages = Math.max(1, Math.ceil((totalCustomers ?? 0) / PAGE_SIZE));
  const hasPrev = pageIndex > 0;
  const hasNext = pageIndex + 1 < totalPages;

  function pageHref(nextPage: number) {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (nextPage > 0) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/admin/customers?${qs}` : "/admin/customers";
  }

  // Fetch booking counts per customer
  const customerIds = (customers ?? []).map((c) => c.id);
  const { data: bookings } = customerIds.length > 0
    ? await adminDb
        .from("bookings")
        .select("customer_id, status")
        .in("customer_id", customerIds)
    : { data: [] };

  // Fetch ratings per customer
  const { data: ratings } = customerIds.length > 0
    ? await adminDb
        .from("ratings")
        .select("customer_id, stars")
        .in("customer_id", customerIds)
    : { data: [] };

  // Aggregate stats
  const bookingCounts = new Map<string, { total: number; completed: number; cancelled: number; flagged: number }>();
  for (const b of bookings ?? []) {
    const prev = bookingCounts.get(b.customer_id) ?? { total: 0, completed: 0, cancelled: 0, flagged: 0 };
    prev.total++;
    if (b.status === "completed") prev.completed++;
    if (b.status === "cancelled_by_customer") prev.cancelled++;
    if (b.status === "flagged") prev.flagged++;
    bookingCounts.set(b.customer_id, prev);
  }

  const ratingCounts = new Map<string, number>();
  for (const r of ratings ?? []) {
    ratingCounts.set(r.customer_id, (ratingCounts.get(r.customer_id) ?? 0) + 1);
  }

  function getStatus(c: { is_active: boolean; deactivated_at: string | null; marked_for_deletion_at: string | null }) {
    if (c.marked_for_deletion_at) return "deletion_pending";
    if (c.deactivated_at || !c.is_active) return "deactivated";
    return "active";
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
            Customers
          </h1>
          <p className="mt-1 text-[14px] text-[#6B7280]">
            {totalCustomers ?? 0} registered customers{query ? ` matching "${query}"` : ""}
          </p>
        </div>
      </div>

      {/* Search */}
      <form method="get" action="/admin/customers" className="mt-5 flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            name="q"
            defaultValue={query}
            placeholder="Search by name or email"
            className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-[13px] text-[#1a2332] placeholder:text-[#9CA3AF] focus:border-[#1a2332]/20 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-11 rounded-xl bg-[#1a2332] px-5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90"
        >
          Search
        </button>
        {query && (
          <Link
            href="/admin/customers"
            className="inline-flex h-11 items-center rounded-xl border border-gray-200 bg-white px-4 text-[12px] font-medium text-[#1a2332] transition-colors hover:bg-gray-50"
          >
            Clear
          </Link>
        )}
      </form>

      {/* Summary cards (reflect the current filtered page) */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: query ? "On this page" : "Total", value: totalCustomers ?? 0, icon: User },
          { label: "Active", value: (customers ?? []).filter((c) => getStatus(c) === "active").length, icon: Shield },
          { label: "Deactivated", value: (customers ?? []).filter((c) => getStatus(c) === "deactivated").length, icon: Ban },
          { label: "With bookings", value: Array.from(bookingCounts.values()).filter((b) => b.total > 0).length, icon: CalendarDays },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-[#9CA3AF]">{stat.label}</p>
                <Icon className="h-4 w-4 text-[#1a2332]/15" />
              </div>
              <p className="mt-2 text-[28px] font-semibold tracking-tight text-[#1a2332]">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Customer table */}
      <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/80">
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">Customer</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">Contact</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">Bookings</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">Reviews</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">Status</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">Joined</th>
              </tr>
            </thead>
            <tbody>
              {(customers ?? []).map((customer, index) => {
                const stats = bookingCounts.get(customer.id) ?? { total: 0, completed: 0, cancelled: 0, flagged: 0 };
                const reviewCount = ratingCounts.get(customer.id) ?? 0;
                const status = getStatus(customer);
                const statusColor = STATUS_COLORS[status] ?? STATUS_COLORS.active;

                return (
                  <tr key={customer.id} className={`border-b border-gray-50 transition-colors hover:bg-gray-50/60 ${index % 2 === 1 ? "bg-gray-50/40" : ""}`}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1a2332]/5">
                          <span className="text-[11px] font-semibold text-[#1a2332]/40">
                            {(customer.full_name ?? "C").charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <p className="text-[13px] font-medium text-[#1a2332]">{customer.full_name}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="space-y-0.5 text-[12px] text-[#6B7280]">
                        <div className="flex items-center gap-1"><Mail className="h-3 w-3" /> {customer.email}</div>
                        {customer.phone && <div className="flex items-center gap-1"><Phone className="h-3 w-3" /> {customer.phone}</div>}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-[13px]">
                        <span className="font-medium text-[#1a2332]">{stats.total}</span>
                        <span className="text-[#9CA3AF]"> total</span>
                        {stats.flagged > 0 && (
                          <span className="ml-2 inline-flex items-center gap-0.5 text-[11px] text-red-500">
                            <AlertTriangle className="h-3 w-3" /> {stats.flagged}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#9CA3AF]">
                        {stats.completed} done &middot; {stats.cancelled} cancelled
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1 text-[13px]">
                        <Star className="h-3 w-3 text-amber-400" />
                        <span className="text-[#1a2332]">{reviewCount}</span>
                        <span className="text-[#9CA3AF]">given</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${statusColor}`}>
                        {status === "deletion_pending" ? "Deletion pending" : status === "deactivated" ? "Deactivated" : "Active"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[12px] text-[#9CA3AF]">
                      {new Date(customer.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </td>
                  </tr>
                );
              })}

              {(!customers || customers.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-[13px] text-[#9CA3AF]">
                    {query ? `No customers match "${query}"` : "No customers registered yet"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {(totalCustomers ?? 0) > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between text-[12px] text-[#6B7280]">
          <p>
            Page {pageIndex + 1} of {totalPages} &middot; showing {customers?.length ?? 0} of {totalCustomers ?? 0}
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
