"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarDays, MapPin, Clock, Phone, Mail, Star, Shield, Home, ArrowRight, X, AlertTriangle } from "lucide-react";
import { cancelBooking } from "./actions";
import { PROVIDER_TIMEZONE, formatTimeLocal } from "@/lib/scheduling";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "Pending", color: "bg-amber-50 text-amber-700" },
  confirmed: { label: "Confirmed", color: "bg-emerald-50 text-emerald-700" },
  completed: { label: "Completed", color: "bg-blue-50 text-blue-700" },
  auto_cancelled: { label: "Auto-cancelled", color: "bg-gray-100 text-[#6B7280]" },
  cancelled_by_customer: { label: "Cancelled", color: "bg-gray-100 text-[#6B7280]" },
  cancelled_by_provider: { label: "Cancelled by professional", color: "bg-gray-100 text-[#6B7280]" },
  flagged: { label: "Flagged", color: "bg-red-50 text-red-600" },
};

export interface BookingProviderData {
  slug: string;
  salon_neighbourhood: string | null;
  users: { full_name: string; phone: string | null; email: string | null };
}

export interface BookingServiceData {
  id: string;
  custom_name: string | null;
  duration_mins: number;
  template_id: string | null;
  service_templates: { name: string } | null;
}

export interface BookingRecord {
  id: string;
  starts_at: string;
  ends_at: string;
  service_type: "salon_visit" | "home_visit";
  agreed_price: number;
  home_visit_surcharge: number;
  status: string;
  pending_expires_at: string | null;
  customer_note: string | null;
  satisfaction_guarantee_used: boolean;
  customer_address: string | null;
  providers: BookingProviderData;
  provider_services: BookingServiceData;
}

interface BookingCardProps {
  booking: BookingRecord;
  isRated: boolean;
}

export default function BookingCard({ booking, isRated }: BookingCardProps) {
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showChangeDateConfirm, setShowChangeDateConfirm] = useState(false);

  const providerData = booking.providers;
  const serviceData = booking.provider_services;
  const statusInfo = STATUS_LABELS[booking.status] ?? STATUS_LABELS.pending;
  const serviceName = serviceData?.service_templates?.name ?? serviceData?.custom_name ?? "Service";
  const isCompleted = booking.status === "completed";
  const isPending = booking.status === "pending";
  const isConfirmed = booking.status === "confirmed";
  const isCancelled = ["cancelled_by_customer", "cancelled_by_provider", "auto_cancelled"].includes(booking.status);
  const canCancel = isPending || isConfirmed;

  const startsAt = new Date(booking.starts_at);
  const ratingDeadline = new Date(startsAt);
  ratingDeadline.setDate(ratingDeadline.getDate() + 7);
  ratingDeadline.setHours(23, 59, 59, 999);
  const canRate = isCompleted && !isRated && new Date() < ratingDeadline;

  let pendingCountdown = "";
  if (isPending && booking.pending_expires_at) {
    const hoursLeft = Math.max(0, Math.round((new Date(booking.pending_expires_at).getTime() - Date.now()) / (1000 * 60 * 60)));
    pendingCountdown = `Professional has ${hoursLeft}h to respond`;
  }

  const totalPrice = (Number(booking.agreed_price) + Number(booking.home_visit_surcharge)).toFixed(0);
  const bookingTime = formatTimeLocal(startsAt);
  const isHomeVisit = booking.service_type === "home_visit";
  const locationText = isHomeVisit ? "Home visit" : providerData?.salon_neighbourhood ?? "Studio";
  const providerSlug = providerData?.slug ?? "";
  const rebookUrl = `/book/${providerSlug}${serviceData?.id ? `?service=${serviceData.id}` : ""}`;

  return (
    <>
      <div className="rounded-2xl bg-white shadow-sm">
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusInfo.color}`}>
              {statusInfo.label}
            </span>
            <span className="text-[12px] text-[#9CA3AF]">
              {startsAt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: PROVIDER_TIMEZONE })}{" "}
              · {bookingTime}
            </span>
          </div>

          <div className="mt-4">
            <h3 className="text-[17px] font-semibold text-[#1a2332]">{serviceName}</h3>
            <p className="mt-0.5 text-[13px] text-[#6B7280]">
              with{" "}
              <Link href={`/providers/${providerSlug}`} className="font-medium text-[#1a2332] transition-colors duration-200 hover:text-[#1a2332]/70">
                {providerData?.users?.full_name ?? "Professional"}
              </Link>
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#6B7280]">
            <span className="flex items-center gap-1.5">
              {isHomeVisit ? <Home className="h-3.5 w-3.5 text-[#9CA3AF]" /> : <MapPin className="h-3.5 w-3.5 text-[#9CA3AF]" />}
              {locationText}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#9CA3AF]" />
              {serviceData?.duration_mins ?? "-"} min
            </span>
            <span className="font-semibold text-[#1a2332]">${totalPrice}</span>
          </div>

          {pendingCountdown && (
            <div className="mt-4 flex items-center gap-2 text-[12px] font-medium text-amber-600">
              <Clock className="h-3.5 w-3.5" /> {pendingCountdown}
            </div>
          )}

          {isConfirmed && providerData?.users && (providerData.users.phone || providerData.users.email) && (
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#9CA3AF]">
              {providerData.users.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {providerData.users.phone}</span>}
              {providerData.users.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {providerData.users.email}</span>}
            </div>
          )}

          {booking.satisfaction_guarantee_used && (
            <div className="mt-4 flex items-center gap-1.5 text-[12px] font-medium text-emerald-600">
              <Shield className="h-3.5 w-3.5" /> Risk-Free guarantee
            </div>
          )}

          {booking.customer_note && (
            <p className="mt-3 text-[12px] text-[#9CA3AF] line-clamp-1">Note: {booking.customer_note}</p>
          )}
        </div>

        {/* Actions */}
        {(canCancel || canRate || isRated || isCancelled) && (
          <div className="flex flex-wrap items-center gap-2 border-t border-gray-50 px-5 py-3 sm:px-6">
            {canCancel && (
              <button
                onClick={() => setShowCancelConfirm(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-200 px-4 text-[12px] font-medium text-red-500 transition-colors duration-200 hover:bg-red-50 active:scale-[0.97] min-h-[44px]"
              >
                <X className="h-3 w-3" /> Cancel
              </button>
            )}

            {canCancel && providerSlug && (
              <button
                onClick={() => setShowChangeDateConfirm(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-gray-200 px-4 text-[12px] font-medium text-[#6B7280] transition-colors duration-200 hover:text-[#1a2332] min-h-[44px]"
              >
                <CalendarDays className="h-3 w-3" /> Change date
              </button>
            )}

            {isCancelled && providerSlug && (
              <Link href={rebookUrl} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1a2332] px-4 text-[12px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]">
                Book again <ArrowRight className="h-3 w-3" />
              </Link>
            )}

            {canRate && (
              <Link href={`/account/rate/${booking.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1a2332] px-4 text-[12px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]">
                <Star className="h-3.5 w-3.5" /> Rate
              </Link>
            )}

            {(canCancel || isCompleted) && providerSlug && (
              <Link href={`/providers/${providerSlug}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-gray-200 px-4 text-[12px] font-medium text-[#6B7280] transition-colors duration-200 hover:text-[#1a2332] min-h-[44px]">
                View profile
              </Link>
            )}

            {isRated && (
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-600">
                <Star className="h-3.5 w-3.5 fill-emerald-600" /> Reviewed
              </span>
            )}
          </div>
        )}
      </div>

      {/* Cancel confirmation dialog */}
      <AnimatePresence>
        {showCancelConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setShowCancelConfirm(false)}
              className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
              className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-md"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#1a2332]">Cancel this booking?</h3>
                  <p className="mt-1 text-[13px] text-[#6B7280]">
                    Your {serviceName} with {providerData?.users?.full_name ?? "your professional"} on{" "}
                    {startsAt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: PROVIDER_TIMEZONE })} at {bookingTime} will be cancelled.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  onClick={() => setShowCancelConfirm(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-[13px] font-medium text-[#6B7280] transition-colors duration-200 hover:bg-gray-50 min-h-[44px]"
                >
                  Keep booking
                </button>
                <form action={cancelBooking}>
                  <input type="hidden" name="booking_id" value={booking.id} />
                  <button
                    type="submit"
                    className="rounded-lg bg-red-600 px-4 py-2.5 text-[13px] font-medium text-white transition-opacity duration-200 hover:opacity-90 min-h-[44px]"
                  >
                    Yes, cancel
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Change date confirmation dialog */}
      <AnimatePresence>
        {showChangeDateConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setShowChangeDateConfirm(false)}
              className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
              className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-md"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50">
                  <CalendarDays className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#1a2332]">Change booking date?</h3>
                  <p className="mt-1 text-[13px] leading-[1.6] text-[#6B7280]">
                    This cancels your current booking and sends a brand-new request to {providerData?.users?.full_name ?? "your professional"}. They will need to accept the new date — it will not be confirmed automatically.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  onClick={() => setShowChangeDateConfirm(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-[13px] font-medium text-[#6B7280] transition-colors duration-200 hover:bg-gray-50 min-h-[44px]"
                >
                  Never mind
                </button>
                <Link
                  href={rebookUrl}
                  className="rounded-lg bg-[#1a2332] px-4 py-2.5 text-[13px] font-medium text-white transition-opacity duration-200 hover:opacity-90 min-h-[44px]"
                >
                  Pick new date
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
