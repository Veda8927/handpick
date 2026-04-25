import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, DollarSign, Star, User, Briefcase, Filter, ChevronLeft, ChevronRight } from "lucide-react";

const PAGE_SIZE = 25;

const STATUS_COLORS: Record<string, string> = {
  pending: "border border-amber-200/60 bg-amber-50 text-amber-700",
  confirmed: "border border-emerald-200/60 bg-[#1D7A4F]/10 text-[#1D7A4F]",
  completed: "border border-blue-200/60 bg-blue-50 text-blue-700",
  auto_cancelled: "border border-gray-200/60 bg-gray-50 text-[#6B7280]",
  cancelled_by_customer: "border border-gray-200/60 bg-gray-50 text-[#6B7280]",
  cancelled_by_provider: "border border-gray-200/60 bg-gray-50 text-[#6B7280]",
  flagged: "border border-red-200/60 bg-red-50 text-red-600",
};

interface PageProps {
  searchParams: Promise<{ status?: string; page?: string }>;
}

export default async function AdminBookingsPage({ searchParams }: PageProps) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();

  // Verify admin role
  const { data: dbUser } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (dbUser?.role !== "admin") redirect("/");

  const params = await searchParams;
  const pageIndex = Math.max(0, Number(params.page ?? "0") || 0);
  const from = pageIndex * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = adminDb
    .from("bookings")
    .select(
      `
      id, starts_at, ends_at, service_type, agreed_price, home_visit_surcharge,
      status, customer_note, created_at, satisfaction_guarantee_used,
      users(full_name, email),
      providers(slug, users(full_name)),
      provider_services(custom_name, service_templates(name)),
      ratings(id, stars)
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }

  const { data: bookings, count: totalBookings } = await query.range(from, to);

  const totalPages = Math.max(1, Math.ceil((totalBookings ?? 0) / PAGE_SIZE));
  const hasPrev = pageIndex > 0;
  const hasNext = pageIndex + 1 < totalPages;

  function pageHref(nextPage: number) {
    const sp = new URLSearchParams();
    if (params.status && params.status !== "all") sp.set("status", params.status);
    if (nextPage > 0) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/admin/bookings?${qs}` : "/admin/bookings";
  }

  const statusFilters = [
    "all",
    "pending",
    "confirmed",
    "completed",
    "auto_cancelled",
    "cancelled_by_customer",
    "cancelled_by_provider",
    "flagged",
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
          All bookings
        </h1>
        <p className="mt-1 text-[13px] text-[#6B7280]">
          {totalBookings ?? 0} total
          {params.status && params.status !== "all" ? ` · ${params.status.replace(/_/g, " ")}` : ""}
        </p>
      </div>

      <div>
        {/* Status filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Filter className="h-3.5 w-3.5 shrink-0 text-[#888]" />
          <div className="flex gap-1.5">
            {statusFilters.map((s) => {
              const isActive = (params.status ?? "all") === s;
              return (
                <Link
                  key={s}
                  href={`/admin/bookings?status=${s}`}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    isActive
                      ? "bg-[#1a2332] text-white"
                      : "text-[#9CA3AF] hover:text-[#6B7280]"
                  }`}
                >
                  {s.replace(/_/g, " ")}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Bookings table */}
        <div className="mt-5 overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/80 text-xs font-medium uppercase tracking-wide text-[#888]">
                  <th className="px-5 py-3 pr-4">
                    <span className="flex items-center gap-1.5">
                      <User className="h-3 w-3" /> Customer
                    </span>
                  </th>
                  <th className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      <Briefcase className="h-3 w-3" /> Provider
                    </span>
                  </th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="h-3 w-3" /> Date
                    </span>
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      <DollarSign className="h-3 w-3" /> Price
                    </span>
                  </th>
                  <th className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      <Star className="h-3 w-3" /> Rated
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(!bookings || bookings.length === 0) && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-[#888]">
                      No bookings yet
                    </td>
                  </tr>
                )}
                {(bookings ?? []).map((b, index) => {
                  const customer = b.users as unknown as {
                    full_name: string;
                    email: string;
                  } | null;
                  const provider = b.providers as unknown as {
                    slug: string;
                    users: { full_name: string };
                  } | null;
                  const service = b.provider_services as unknown as {
                    custom_name: string | null;
                    service_templates: { name: string } | null;
                  } | null;
                  const ratings = b.ratings as unknown as
                    | { id: string; stars: number }[]
                    | null;
                  const hasRating = ratings && ratings.length > 0;
                  const statusColor =
                    STATUS_COLORS[b.status] ?? "border border-gray-200/60 bg-gray-50 text-[#888]";

                  return (
                    <tr
                      key={b.id}
                      className={`border-b border-gray-50 transition-colors hover:bg-gray-50/60 ${index % 2 === 1 ? "bg-gray-50/40" : ""}`}
                    >
                      <td className="px-5 py-3.5 pr-4">
                        <p className="font-medium text-[#1a2332]">
                          {customer?.full_name ?? "\u2014"}
                        </p>
                        <p className="text-xs text-[#888]">
                          {customer?.email ?? ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/providers/${provider?.slug ?? ""}`}
                          className="font-medium text-[#1a2332] font-medium transition-colors duration-200 hover:text-[#1a2332]/70"
                        >
                          {provider?.users?.full_name ?? "\u2014"}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-[#1a2332]">
                        {service?.service_templates?.name ??
                          service?.custom_name ??
                          "\u2014"}
                      </td>
                      <td className="px-4 py-3.5 text-[#1a2332]">
                        {new Date(b.starts_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          timeZone: "America/Denver",
                        })}
                        {" · "}
                        {new Date(b.starts_at).toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                          timeZone: "America/Denver",
                        })}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-medium ${statusColor}`}
                        >
                          {b.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#1a2332]">
                        $
                        {(
                          Number(b.agreed_price) +
                          Number(b.home_visit_surcharge)
                        ).toFixed(0)}
                      </td>
                      <td className="px-4 py-3.5">
                        {hasRating ? (
                          <span className="text-amber-500">
                            {"\u2605".repeat(ratings[0].stars)}
                          </span>
                        ) : (
                          <span className="text-gray-300">\u2014</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {(totalBookings ?? 0) > PAGE_SIZE && (
          <div className="mt-4 flex items-center justify-between text-[12px] text-[#6B7280]">
            <p>
              Page {pageIndex + 1} of {totalPages} &middot; showing {bookings?.length ?? 0} of {totalBookings ?? 0}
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
    </div>
  );
}
