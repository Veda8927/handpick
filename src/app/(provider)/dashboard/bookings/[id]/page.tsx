import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Phone, Mail, DollarSign } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { PROVIDER_TIMEZONE, formatTimeLocal } from "@/lib/scheduling";
import { getProviderHomePath } from "@/lib/provider-flow";

export const metadata = { title: "Booking detail" };

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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

  const { data: booking } = await adminDb
    .from("bookings")
    .select(
      `
      id, starts_at, ends_at, status, service_type,
      agreed_price, home_visit_surcharge, customer_note, customer_address,
      pending_expires_at,
      users(full_name, phone, email),
      provider_services(custom_name, duration_mins, service_templates(name))
    `,
    )
    .eq("id", id)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!booking) notFound();

  const customer = booking.users as unknown as {
    full_name: string;
    phone: string | null;
    email: string | null;
  } | null;
  const svc = booking.provider_services as unknown as {
    custom_name: string | null;
    duration_mins: number;
    service_templates: { name: string } | null;
  } | null;
  const serviceName = svc?.service_templates?.name ?? svc?.custom_name ?? "Service";
  const startsAt = new Date(booking.starts_at as string);
  const endsAt = new Date(booking.ends_at as string);
  const price = Number(booking.agreed_price) + Number(booking.home_visit_surcharge ?? 0);

  const dateLabel = startsAt.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: PROVIDER_TIMEZONE,
  });

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link
        href="/dashboard/bookings"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to bookings
      </Link>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-900/40">
          {statusLabel(booking.status as string)}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-gray-900 sm:text-3xl">
          {customer?.full_name ?? "Customer"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">{serviceName}</p>
      </div>

      <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
        <DetailRow
          icon={<Clock className="h-4 w-4" />}
          label="When"
          value={`${dateLabel} · ${formatTimeLocal(startsAt)} to ${formatTimeLocal(endsAt)}`}
        />
        <DetailRow
          icon={<DollarSign className="h-4 w-4" />}
          label="Price"
          value={`$${price.toFixed(0)}`}
        />
        <DetailRow
          icon={<MapPin className="h-4 w-4" />}
          label={booking.service_type === "home_visit" ? "Home visit" : "Salon visit"}
          value={booking.customer_address || "Provider location"}
        />
        {customer?.phone && (
          <DetailRow
            icon={<Phone className="h-4 w-4" />}
            label="Phone"
            value={
              <a href={`tel:${customer.phone}`} className="text-gray-900 underline">
                {customer.phone}
              </a>
            }
          />
        )}
        {customer?.email && (
          <DetailRow
            icon={<Mail className="h-4 w-4" />}
            label="Email"
            value={
              <a href={`mailto:${customer.email}`} className="text-gray-900 underline">
                {customer.email}
              </a>
            }
          />
        )}
      </ul>

      {booking.customer_note && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-900/40">
            Note from customer
          </p>
          <p className="mt-1 text-sm italic text-gray-500">
            &ldquo;{booking.customer_note}&rdquo;
          </p>
        </div>
      )}

      <p className="text-center text-xs text-gray-400">
        Open the inbox to accept, decline, or mark complete.
      </p>
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-50 text-gray-900/60">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-wide text-gray-400">{label}</p>
        <div className="mt-0.5 text-sm text-gray-900">{value}</div>
      </div>
    </li>
  );
}

function statusLabel(status: string): string {
  return (
    {
      pending: "Waiting for you",
      confirmed: "Confirmed",
      completed: "Completed",
      cancelled_by_customer: "Cancelled by customer",
      cancelled_by_provider: "Cancelled",
      auto_cancelled: "Expired",
      flagged: "Flagged",
    }[status] ?? status
  );
}
