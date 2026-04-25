"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Calendar, Clock, MapPin, DollarSign, Phone, Mail, ArrowRight } from "lucide-react";
import Navbar from "@/components/shared/navbar";
import { PROVIDER_TIMEZONE, formatTimeLocal } from "@/lib/scheduling";

interface ConfirmationContentProps {
  booking: {
    id: string;
    starts_at: string;
    ends_at: string;
    base_price: number;
    adjusted_price: number;
    service_type: string;
    agreed_price: number;
    home_visit_surcharge: number;
    customer_note: string | null;
  };
  provider: {
    salon_neighbourhood: string | null;
  } | null;
  providerUser: {
    full_name: string;
    phone: string | null;
    email: string | null;
  } | null;
}

export default function ConfirmationContent({ booking, provider, providerUser }: ConfirmationContentProps) {
  const total = (Number(booking.agreed_price) + Number(booking.home_visit_surcharge)).toFixed(2);
  const providerName = providerUser?.full_name?.trim() || "Your professional";
  const startsAt = new Date(booking.starts_at);
  const dateLabel = startsAt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "long",
    day: "numeric",
    timeZone: PROVIDER_TIMEZONE,
  });
  const timeLabel = formatTimeLocal(startsAt);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-xl px-4 py-10 sm:py-12 md:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
          className="rounded-2xl bg-white p-8 text-center shadow-sm sm:p-10"
        >
          {/* Success icon */}
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.1, ease: [0.25, 1, 0.5, 1] }}
            className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500">
              <Check className="h-5 w-5 text-white" strokeWidth={3} />
            </div>
          </motion.div>

          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
            Booking sent
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-[14px] leading-relaxed text-[#6B7280]">
            {providerName} has 24 hours to respond. We&apos;ll email you when they accept.
          </p>

          {/* Details */}
          <div className="mt-8 space-y-2 text-left">
            {[
              { icon: Calendar, label: "Date", value: dateLabel },
              { icon: Clock, label: "Time", value: timeLabel },
              { icon: MapPin, label: "Location", value: booking.service_type === "salon_visit" ? provider?.salon_neighbourhood ?? "Provider location" : "Home visit" },
              { icon: DollarSign, label: "Total", value: `$${total}` },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center justify-between rounded-xl bg-[#FAFAFA] px-4 py-3.5 text-[13px]">
                <span className="flex items-center gap-2 text-[#6B7280]">
                  <Icon className="h-4 w-4" /> {label}
                </span>
                <span className="font-semibold text-[#1a2332]">{value}</span>
              </div>
            ))}
          </div>

          {/* Contact */}
          {(providerUser?.phone || providerUser?.email) && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[12px] text-[#9CA3AF]">
              {providerUser.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {providerUser.phone}</span>}
              {providerUser.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {providerUser.email}</span>}
            </div>
          )}

          <p className="mt-4 text-[12px] text-[#9CA3AF]">
            Payment is handled directly at the appointment.
          </p>

          {/* Actions */}
          <div className="mt-8 space-y-3">
            <Link
              href="/account"
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]"
            >
              View my bookings
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/browse"
              className="flex h-12 items-center justify-center rounded-xl border border-gray-200 text-[14px] font-medium text-[#1a2332] transition-colors duration-200 hover:bg-gray-50 active:scale-[0.97] min-h-[44px]"
            >
              Browse more professionals
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
