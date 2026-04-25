"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, CheckCircle, Clock, AlertCircle, Phone, Mail } from "lucide-react";
import { acceptBooking, declineBooking, markBookingComplete, reportMisuse } from "./actions";
import { PROVIDER_TIMEZONE, formatTimeLocal } from "@/lib/scheduling";

interface BookingData {
  id: string;
  starts_at: string;
  ends_at: string;
  base_price: number;
  adjusted_price: number;
  service_type: "salon_visit" | "home_visit";
  agreed_price: number;
  home_visit_surcharge: number;
  status: string;
  customer_note: string | null;
  pending_expires_at: string | null;
  customer_address: string | null;
  satisfaction_guarantee_used: boolean;
  users: { full_name: string; phone: string | null; email: string | null };
  provider_services: {
    custom_name: string | null;
    duration_mins: number;
    service_templates: { name: string } | null;
  };
}

interface BookingsInboxClientProps {
  bookings: BookingData[];
}

// Tab labels written in stylist-speak, not PM-speak. "Waiting for you" is the
// phrase that actually gets a provider's attention.
const TABS = [
  { key: "waiting", label: "Waiting for you", icon: Clock },
  { key: "confirmed", label: "Confirmed", icon: Check },
  { key: "past", label: "Past", icon: CheckCircle },
] as const;

type TabKey = (typeof TABS)[number]["key"];

type ActionKind = "accept" | "decline" | "complete";

export default function BookingsInboxClient({ bookings }: BookingsInboxClientProps) {
  const [tab, setTab] = useState<TabKey>("waiting");
  const [actionState, setActionState] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState<{ id: string; kind: ActionKind } | null>(null);

  function setError(id: string, message: string | null) {
    setActionError((s) => {
      const next = { ...s };
      if (message) next[id] = message;
      else delete next[id];
      return next;
    });
  }

  const filtered = bookings.filter((b) => {
    if (tab === "waiting") return b.status === "pending";
    if (tab === "confirmed") return b.status === "confirmed";
    return ["completed", "cancelled_by_customer", "cancelled_by_provider", "auto_cancelled", "flagged"].includes(
      b.status,
    );
  });

  function getTabCount(key: TabKey): number {
    return bookings.filter((b) => {
      if (key === "waiting") return b.status === "pending";
      if (key === "confirmed") return b.status === "confirmed";
      return !["pending", "confirmed"].includes(b.status);
    }).length;
  }

  async function runAction(id: string, kind: ActionKind) {
    setError(id, null);
    setActionState((s) => ({ ...s, [id]: `${kind}ing` }));
    const fn = kind === "accept" ? acceptBooking : kind === "decline" ? declineBooking : markBookingComplete;
    const result = await fn(id);
    if (result?.error) {
      setActionState((s) => ({ ...s, [id]: "" }));
      setError(id, result.error);
      return;
    }
    setActionState((s) => ({ ...s, [id]: `${kind}ed` }));
  }

  function askConfirm(id: string, kind: ActionKind) {
    setConfirming({ id, kind });
  }

  function cancelConfirm() {
    setConfirming(null);
  }

  async function commitConfirm() {
    if (!confirming) return;
    const { id, kind } = confirming;
    setConfirming(null);
    await runAction(id, kind);
  }

  function getServiceName(b: BookingData): string {
    return (
      b.provider_services?.service_templates?.name ??
      b.provider_services?.custom_name ??
      "Service"
    );
  }

  function getStatusBadge(status: string) {
    const styles: Record<string, string> = {
      completed: "bg-emerald-700/10 text-emerald-700",
      cancelled_by_customer: "bg-red-50 text-red-600",
      cancelled_by_provider: "bg-red-50 text-red-600",
      auto_cancelled: "bg-gray-100 text-gray-400",
      flagged: "bg-amber-50 text-amber-700",
    };
    const labels: Record<string, string> = {
      completed: "Completed",
      cancelled_by_customer: "Cancelled",
      cancelled_by_provider: "Cancelled",
      auto_cancelled: "Expired",
      flagged: "Flagged",
    };
    return (
      <span
        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
          styles[status] ?? "bg-gray-100 text-gray-400"
        }`}
      >
        {labels[status] ?? status}
      </span>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-gray-900 sm:text-3xl">
        Bookings
      </h1>

      <div className="mt-5 flex gap-1 rounded-2xl bg-gray-100/80 p-1.5">
        {TABS.map((t) => {
          const count = getTabCount(t.key);
          const Icon = t.icon;
          const isSelected = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`group relative flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-medium transition-all duration-200 ${
                isSelected
                  ? "bg-white text-gray-900 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                  : "text-gray-400 hover:text-gray-500"
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 transition-colors ${
                  isSelected ? "text-gray-900" : "text-gray-400"
                }`}
              />
              <span className="truncate">{t.label}</span>
              {count > 0 && (
                <span
                  className={`ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-semibold transition-colors ${
                    isSelected
                      ? t.key === "waiting"
                        ? "bg-gray-900 text-white"
                        : "bg-gray-200 text-gray-900"
                      : "bg-gray-200/80 text-gray-400"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-5 space-y-3">
        <AnimatePresence mode="popLayout">
          {filtered.length === 0 && (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="rounded-2xl border border-gray-200/60 bg-white p-10 text-center shadow-sm"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100">
                <AlertCircle className="h-5 w-5 text-gray-400" />
              </div>
              <p className="mt-3 text-sm text-gray-500">
                {tab === "waiting" && "No bookings waiting for you right now."}
                {tab === "confirmed" && "No confirmed bookings yet."}
                {tab === "past" && "No past bookings yet."}
              </p>
            </motion.div>
          )}

          {filtered.map((booking, index) => {
            const state = actionState[booking.id];
            const customer = booking.users;
            const now = new Date();
            const endTime = new Date(booking.ends_at);
            const appointmentEnded = endTime.getTime() <= now.getTime();
            const deadlineDate = booking.pending_expires_at ? new Date(booking.pending_expires_at) : null;
            const deadlineLabel = deadlineDate ? formatDeadline(deadlineDate, now) : null;
            const deadlineUrgent = deadlineDate && deadlineDate.getTime() - now.getTime() < 60 * 60 * 1000;

            return (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, delay: index * 0.03 }}
                className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-900/10">
                        <span className="text-xs font-semibold text-gray-900">
                          {(customer?.full_name ?? "C").charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/dashboard/bookings/${booking.id}`}
                          className="text-sm font-semibold text-gray-900 hover:underline"
                        >
                          {customer?.full_name ?? "Customer"}
                        </Link>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {getServiceName(booking)} ·{" "}
                          {new Date(booking.starts_at).toLocaleDateString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            timeZone: PROVIDER_TIMEZONE,
                          })}{" "}
                          at {formatTimeLocal(new Date(booking.starts_at))}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-semibold text-gray-900">
                      ${(Number(booking.agreed_price) + Number(booking.home_visit_surcharge)).toFixed(0)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        booking.service_type === "home_visit"
                          ? "bg-[#5B4DA0]/10 text-[#5B4DA0]"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {booking.service_type === "salon_visit" ? "Salon" : "Home visit"}
                    </span>
                  </div>
                </div>

                {booking.status === "pending" && deadlineLabel && (
                  <div
                    className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                      deadlineUrgent
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-amber-200 bg-amber-50 text-amber-700"
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    Reply by {deadlineLabel}
                  </div>
                )}

                {booking.customer_note && (
                  <div className="mt-3 rounded-xl bg-gray-50 px-3 py-2.5">
                    <p className="text-xs italic text-gray-500">
                      &ldquo;{booking.customer_note}&rdquo;
                    </p>
                  </div>
                )}

                {booking.status === "confirmed" && customer && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {customer.phone && (
                      <a
                        href={`tel:${customer.phone}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-xs font-medium text-gray-900 hover:border-gray-900"
                      >
                        <Phone className="h-3 w-3" />
                        {customer.phone}
                      </a>
                    )}
                    {customer.email && (
                      <a
                        href={`mailto:${customer.email}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-xs font-medium text-gray-900 hover:border-gray-900"
                      >
                        <Mail className="h-3 w-3" />
                        {customer.email}
                      </a>
                    )}
                    {booking.customer_address && (
                      <p className="mt-1 basis-full text-xs text-gray-500">
                        {booking.customer_address}
                      </p>
                    )}
                  </div>
                )}

                {tab === "past" && (
                  <div className="mt-3 flex items-center gap-2">
                    {getStatusBadge(booking.status)}
                    {booking.status === "completed" &&
                      booking.satisfaction_guarantee_used &&
                      !actionState[`misuse-${booking.id}`] && (
                        <button
                          onClick={async () => {
                            setError(booking.id, null);
                            setActionState((s) => ({ ...s, [`misuse-${booking.id}`]: "reporting" }));
                            const result = await reportMisuse(booking.id);
                            if (result?.error) {
                              setActionState((s) => ({ ...s, [`misuse-${booking.id}`]: "" }));
                              setError(booking.id, result.error);
                              return;
                            }
                            setActionState((s) => ({ ...s, [`misuse-${booking.id}`]: "reported" }));
                          }}
                          className="ml-auto flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-100"
                        >
                          <AlertCircle className="h-3.5 w-3.5" />
                          Report misuse
                        </button>
                      )}
                    {actionState[`misuse-${booking.id}`] === "reported" && (
                      <span className="ml-auto text-xs font-semibold text-amber-600">
                        Reported
                      </span>
                    )}
                  </div>
                )}

                {booking.status === "pending" && !state && (
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => askConfirm(booking.id, "accept")}
                      className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-emerald-800 hover:shadow-md active:scale-[0.98]"
                    >
                      <Check className="h-4 w-4" /> Accept
                    </button>
                    <button
                      onClick={() => askConfirm(booking.id, "decline")}
                      className="flex min-h-[44px] items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-300 hover:shadow-md active:scale-[0.98]"
                    >
                      <X className="h-4 w-4 text-gray-400" /> Decline
                    </button>
                  </div>
                )}

                {booking.status === "confirmed" && !state && (
                  <button
                    onClick={() => askConfirm(booking.id, "complete")}
                    disabled={!appointmentEnded}
                    title={appointmentEnded ? undefined : "Enabled after the appointment ends."}
                    className="mt-4 flex min-h-[44px] items-center gap-2 rounded-xl bg-gray-900 px-5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:opacity-90 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:opacity-100"
                  >
                    <CheckCircle className="h-4 w-4" />
                    {appointmentEnded ? "Mark as complete" : "Available after appointment"}
                  </button>
                )}

                {state && state !== "" && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 flex items-center gap-1.5"
                  >
                    <CheckCircle className="h-4 w-4 text-emerald-700" />
                    <p className="text-xs font-semibold capitalize text-emerald-700">{state}</p>
                  </motion.div>
                )}

                {actionError[booking.id] && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{actionError[booking.id]}</span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {confirming && (
        <ConfirmDialog
          kind={confirming.kind}
          onCancel={cancelConfirm}
          onConfirm={commitConfirm}
        />
      )}
    </motion.div>
  );
}

function ConfirmDialog({
  kind,
  onCancel,
  onConfirm,
}: {
  kind: ActionKind;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = {
    accept: {
      title: "Accept this booking?",
      body: "The customer will get a confirmation email right away.",
      confirm: "Yes, accept",
      destructive: false,
    },
    decline: {
      title: "Decline this booking?",
      body: "The customer will be notified. This can't be undone.",
      confirm: "Yes, decline",
      destructive: true,
    },
    complete: {
      title: "Mark as complete?",
      body: "Only do this after you've actually finished the appointment.",
      confirm: "Yes, mark complete",
      destructive: false,
    },
  }[kind];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
        <h3 className="text-lg font-semibold text-gray-900">{copy.title}</h3>
        <p className="mt-2 text-sm text-gray-500">{copy.body}</p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl text-sm font-semibold text-white ${
              copy.destructive ? "bg-red-600" : "bg-gray-900"
            }`}
          >
            {copy.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}

function formatDeadline(d: Date, now: Date): string {
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isToday) return `${time} today`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate();
  if (isTomorrow) return `${time} tomorrow`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + ` ${time}`;
}
