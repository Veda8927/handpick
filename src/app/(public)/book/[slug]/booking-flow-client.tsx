"use client";

import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Check, Clock, MapPin, Shield, CalendarDays, Mail,
  ChevronRight, ChevronLeft, Home, AlertTriangle, Info, Zap,
} from "lucide-react";
import { createBooking } from "./actions";
import Navbar from "@/components/shared/navbar";
import {
  generateTimeSlots,
  isDateBookable,
  formatDateYMD,
  parseDateYMD,
  type WeeklyShift,
  type ScheduleException,
  type PricingRule,
  type ExistingBookingRange,
  type TimeSlot,
} from "@/lib/scheduling";

interface Service {
  id: string;
  custom_name: string | null;
  description: string | null;
  price: number;
  duration_mins: number;
  buffer_after_mins: number;
  home_visit_available: boolean;
  is_active: boolean;
  sort_order: number;
  service_templates: { name: string } | null;
}

interface ProviderData {
  id: string;
  slug: string;
  salon_neighbourhood: string | null;
  home_visits_enabled: boolean;
  home_visit_radius_miles: number | null;
  home_visit_surcharge: number | null;
  satisfaction_guarantee_active: boolean;
  users: { full_name: string; avatar_url: string | null; phone: string | null; email: string | null };
  provider_services: Service[];
}

interface BookingFlowClientProps {
  provider: ProviderData;
  preselectedServiceId: string | null;
  isLoggedIn: boolean;
  weeklyHours: WeeklyShift[];
  pricingRules: PricingRule[];
  exceptions: ScheduleException[];
  liveBookings: ExistingBookingRange[];
}

const STEPS = ["Service", "Location", "Date & time", "Account", "Confirm"] as const;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const stepAnim = {
  initial: { opacity: 0, x: 30 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -30 },
  transition: { duration: 0.2, ease: [0.25, 1, 0.5, 1] as const },
};

export default function BookingFlowClient({
  provider,
  preselectedServiceId,
  isLoggedIn,
  weeklyHours,
  pricingRules,
  exceptions,
  liveBookings,
}: BookingFlowClientProps) {
  const services = (provider.provider_services ?? [])
    .filter((s) => s.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  const [step, setStep] = useState(preselectedServiceId ? 2 : 1);
  const [selectedServiceId, setSelectedServiceId] = useState(preselectedServiceId ?? "");
  const [serviceType, setServiceType] = useState<"salon_visit" | "home_visit">("salon_visit");
  const [customerAddress, setCustomerAddress] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [customerNote, setCustomerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedService = services.find((s) => s.id === selectedServiceId);

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const rulesById = useMemo(
    () => Object.fromEntries(pricingRules.map((r) => [r.id, r])),
    [pricingRules]
  );

  // Generate days in the visible month
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: { dateStr: string; day: number }[] = [];
    for (let i = 0; i < firstDay.getDay(); i++) days.push({ dateStr: "", day: 0 });
    for (let d = 1; d <= lastDay.getDate(); d++) {
      days.push({
        dateStr: `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        day: d,
      });
    }
    return days;
  }, [calendarMonth]);

  // For any visible date, figure out whether the provider works that day
  const dateAvailability = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const { dateStr } of calendarDays) {
      if (!dateStr) continue;
      map[dateStr] = isDateBookable({ date: dateStr, weeklyHours, exceptions });
    }
    return map;
  }, [calendarDays, weeklyHours, exceptions]);

  // Compute time slots for the selected date + service
  const timeSlots = useMemo<TimeSlot[]>(() => {
    if (!selectedDate || !selectedService) return [];
    return generateTimeSlots({
      date: selectedDate,
      serviceDurationMins: selectedService.duration_mins,
      bufferAfterMins: selectedService.buffer_after_mins ?? 0,
      basePrice: Number(selectedService.price),
      weeklyHours,
      exceptions,
      pricingRules: rulesById,
      existingBookings: liveBookings,
    });
  }, [selectedDate, selectedService, weeklyHours, exceptions, rulesById, liveBookings]);

  // Clear the selected slot if the user navigates away or picks a new date
  useEffect(() => {
    setSelectedSlot(null);
  }, [selectedDate, selectedServiceId, serviceType]);

  function getSurcharge() {
    return serviceType === "home_visit" ? Number(provider.home_visit_surcharge ?? 0) : 0;
  }
  function getServiceName(s: Service) {
    return s.service_templates?.name ?? s.custom_name ?? "Service";
  }

  /** Find the earliest bookable slot across the next 60 days */
  function jumpToEarliest() {
    if (!selectedService) return;
    const now = new Date();
    for (let i = 0; i < 60; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const ymd = formatDateYMD(d);
      if (!isDateBookable({ date: ymd, weeklyHours, exceptions })) continue;
      const slots = generateTimeSlots({
        date: ymd,
        serviceDurationMins: selectedService.duration_mins,
        bufferAfterMins: selectedService.buffer_after_mins ?? 0,
        basePrice: Number(selectedService.price),
        weeklyHours,
        exceptions,
        pricingRules: rulesById,
        existingBookings: liveBookings,
      });
      if (slots.length > 0) {
        setCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));
        setSelectedDate(ymd);
        setSelectedSlot(slots[0]);
        return;
      }
    }
  }

  async function handleSubmit() {
    setError(null);

    if (!selectedService) return setError("Please choose a service.");
    if (!selectedDate) return setError("Please pick a date.");
    if (!selectedSlot) return setError("Please pick a time.");
    if (serviceType === "home_visit" && !customerAddress.trim()) {
      return setError("Please enter an address for the home visit.");
    }

    setSubmitting(true);

    const formData = new FormData();
    formData.set("provider_id", provider.id);
    formData.set("provider_slug", provider.slug);
    formData.set("service_id", selectedServiceId);
    formData.set("starts_at", selectedSlot.startsAt);
    formData.set("service_type", serviceType);
    formData.set("customer_address", customerAddress);
    formData.set("customer_note", customerNote);
    formData.set("home_visit_surcharge", String(getSurcharge()));
    if (selectedSlot.pricingRuleId) {
      formData.set("pricing_rule_id", selectedSlot.pricingRuleId);
    }

    try {
      const result = await createBooking(formData);
      if (result?.error) {
        setError(result.error);
        setSubmitting(false);
      }
    } catch (err) {
      if (
        err &&
        typeof err === "object" &&
        "digest" in err &&
        typeof (err as { digest?: unknown }).digest === "string" &&
        ((err as { digest: string }).digest.startsWith("NEXT_REDIRECT") ||
          (err as { digest: string }).digest === "NEXT_NOT_FOUND")
      ) {
        throw err;
      }
      console.error("createBooking threw:", err);
      setError(
        "Something went wrong creating your booking. Please try again or check your account page to see if it was created."
      );
      setSubmitting(false);
    }
  }

  const effectiveStep = isLoggedIn && step === 4 ? 5 : step;
  const displayStep = Math.min(step, 5);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-xl px-4 py-8 sm:py-10 md:px-6 lg:px-8">
        {/* Back + title */}
        <div className="mb-6 flex items-center gap-3">
          {step > 1 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6B7280] transition-colors duration-200 hover:bg-white hover:text-[#1a2332] min-h-[44px] min-w-[44px]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <Link
              href={`/providers/${provider.slug}`}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6B7280] transition-colors duration-200 hover:bg-white hover:text-[#1a2332] min-h-[44px] min-w-[44px]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
          <div>
            <p className="text-[15px] font-semibold text-[#1a2332]">Book with {provider.users.full_name}</p>
            <p className="text-[12px] text-[#6B7280]">
              Step {displayStep} of 5 · {STEPS[displayStep - 1]}
            </p>
          </div>
        </div>

        <div className="mb-8 h-1 overflow-hidden rounded-full bg-gray-200">
          <motion.div
            className="h-full rounded-full bg-[#1a2332]"
            initial={false}
            animate={{ width: `${(displayStep / 5) * 100}%` }}
            transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
          />
        </div>

        <AnimatePresence mode="wait">
          {/* ── Step 1: Service ── */}
          {effectiveStep === 1 && (
            <motion.div key="s1" {...stepAnim}>
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[24px]">
                Choose a service
              </h2>
              <p className="mt-1 text-[13px] text-[#6B7280]">Select the service you'd like to book</p>
              <div className="mt-6 space-y-3">
                {services.map((service, idx) => {
                  const isSelected = selectedServiceId === service.id;
                  return (
                    <motion.button
                      key={service.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.04, duration: 0.2 }}
                      onClick={() => {
                        setSelectedServiceId(service.id);
                        setStep(2);
                      }}
                      className={`group flex w-full items-center gap-4 rounded-2xl bg-white p-5 text-left shadow-sm transition-all duration-200 ${
                        isSelected ? "ring-2 ring-[#1a2332]" : "hover:shadow-md"
                      }`}
                    >
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200 ${
                          isSelected ? "border-[#1a2332] bg-[#1a2332]" : "border-gray-300"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold text-[#1a2332]">{getServiceName(service)}</p>
                        {service.description && (
                          <p className="mt-0.5 text-[12px] text-[#6B7280] line-clamp-1">{service.description}</p>
                        )}
                        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[#9CA3AF]">
                          <Clock className="h-3 w-3" /> {service.duration_mins} min
                        </p>
                      </div>
                      <span className="shrink-0 text-[16px] font-semibold tabular-nums text-[#1a2332]">
                        ${Number(service.price).toFixed(0)}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ── Step 2: Location ── */}
          {effectiveStep === 2 && (
            <motion.div key="s2" {...stepAnim}>
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[24px]">Where?</h2>
              <p className="mt-1 text-[13px] text-[#6B7280]">Choose your preferred location</p>
              <div className="mt-6 space-y-3">
                <button
                  onClick={() => {
                    setServiceType("salon_visit");
                    setStep(3);
                  }}
                  className={`group flex w-full items-center gap-4 rounded-2xl bg-white p-5 text-left shadow-sm transition-all duration-200 ${
                    serviceType === "salon_visit" ? "ring-2 ring-[#1a2332]" : "hover:shadow-md"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FAFAFA]">
                    <MapPin className="h-5 w-5 text-[#1a2332]/40" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[14px] font-semibold text-[#1a2332]">At their location</p>
                    <p className="text-[12px] text-[#6B7280]">{provider.salon_neighbourhood}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#9CA3AF] transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>

                {provider.home_visits_enabled && selectedService?.home_visit_available ? (
                  <button
                    onClick={() => setServiceType("home_visit")}
                    className={`group flex w-full items-center gap-4 rounded-2xl bg-white p-5 text-left shadow-sm transition-all duration-200 ${
                      serviceType === "home_visit" ? "ring-2 ring-[#1a2332]" : "hover:shadow-md"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FAFAFA]">
                      <Home className="h-5 w-5 text-[#1a2332]/40" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-[#1a2332]">Home visit</p>
                      {(provider.home_visit_surcharge ?? 0) > 0 && (
                        <p className="text-[12px] text-[#6B7280]">
                          +${Number(provider.home_visit_surcharge).toFixed(0)} travel fee
                        </p>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#9CA3AF]" />
                  </button>
                ) : !provider.home_visits_enabled ? (
                  <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-4 text-[12px] text-[#6B7280]">
                    <Home className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                    This professional does not offer home visits
                  </div>
                ) : selectedService && !selectedService.home_visit_available ? (
                  <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-4 text-[12px] text-[#6B7280]">
                    <Home className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                    Home visits are not available for this service
                  </div>
                ) : null}

                {serviceType === "home_visit" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-2xl bg-white p-5 shadow-sm">
                      <label className="mb-2 block text-[13px] font-semibold text-[#1a2332]">Your address</label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                        <input
                          type="text"
                          value={customerAddress}
                          onChange={(e) => setCustomerAddress(e.target.value)}
                          className="h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-11 pr-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] focus:border-[#1a2332]/20 focus:bg-white focus:outline-none"
                          placeholder="Enter your full address"
                        />
                      </div>
                      <p className="mt-2 text-[11px] text-[#9CA3AF]">
                        Shared only after your professional accepts
                      </p>
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-3 flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-[12px] text-blue-700"
                      >
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          Travel availability depends on your distance from the provider. The
                          provider may decline if your location is outside their service area.
                        </span>
                      </motion.div>
                      {customerAddress.trim() && provider.home_visit_radius_miles != null && (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-100 bg-amber-50 p-3 text-[12px] text-amber-700"
                        >
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>
                            This professional travels up to {provider.home_visit_radius_miles} miles
                            from {provider.salon_neighbourhood ?? "their location"}. If your address is
                            outside this area, they may not be able to visit.
                          </span>
                        </motion.div>
                      )}
                      <button
                        onClick={() => customerAddress.trim() && setStep(3)}
                        disabled={!customerAddress.trim()}
                        className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[13px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] disabled:opacity-40 min-h-[44px]"
                      >
                        Continue <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {/* ── Step 3: Date + time ── */}
          {effectiveStep === 3 && selectedService && (
            <motion.div key="s3" {...stepAnim}>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[24px]">
                    Pick a date &amp; time
                  </h2>
                  <p className="mt-1 text-[13px] text-[#6B7280]">
                    {selectedService.duration_mins} min appointment
                  </p>
                </div>
                <button
                  type="button"
                  onClick={jumpToEarliest}
                  className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-[12px] font-medium text-[#1a2332] transition-colors hover:bg-gray-50"
                >
                  <Zap className="h-3.5 w-3.5" /> Earliest
                </button>
              </div>

              <div className="mt-5 rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={() =>
                      setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-[#6B7280] hover:bg-gray-50"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <p className="text-[14px] font-semibold text-[#1a2332]">
                    {calendarMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  </p>
                  <button
                    onClick={() =>
                      setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-[#6B7280] hover:bg-gray-50"
                    aria-label="Next month"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAYS.map((d) => (
                    <div key={d} className="py-2 text-center text-[11px] font-medium text-[#9CA3AF]">
                      {d}
                    </div>
                  ))}
                  {calendarDays.map(({ dateStr, day }, i) => {
                    if (!dateStr) return <div key={`e-${i}`} />;
                    const todayYmd = formatDateYMD(new Date());
                    const isPast = dateStr < todayYmd;
                    const isToday = dateStr === todayYmd;
                    const isUnavailable = isPast || !dateAvailability[dateStr];
                    const isSelected = selectedDate === dateStr;

                    return (
                      <button
                        key={dateStr}
                        disabled={isUnavailable}
                        onClick={() => setSelectedDate(dateStr)}
                        className={`relative flex min-h-[44px] flex-col items-center justify-center rounded-xl border p-1.5 text-[13px] transition-colors duration-150 ${
                          isUnavailable
                            ? "cursor-not-allowed border-transparent text-gray-200"
                            : isSelected
                              ? "border-[#1a2332] bg-[#1a2332] text-white"
                              : "border-gray-200 bg-white text-[#1a2332] hover:bg-gray-50"
                        }`}
                      >
                        <span
                          className={`font-semibold ${isToday && !isSelected && !isUnavailable ? "text-[#1a2332]" : ""}`}
                        >
                          {day}
                        </span>
                        {isToday && !isSelected && !isUnavailable && (
                          <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#1a2332]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time slot list */}
              {selectedDate && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-5"
                >
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
                    Available times ·{" "}
                    {parseDateYMD(selectedDate).toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>

                  {timeSlots.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 text-center text-[13px] text-[#9CA3AF]">
                      No open times on this date.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {timeSlots.map((slot) => {
                        const isSelected = selectedSlot?.startsAt === slot.startsAt;
                        const hasAdjustment = slot.adjustmentPercent !== 0;
                        return (
                          <button
                            key={slot.startsAt}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-[13px] transition-colors duration-150 ${
                              isSelected
                                ? "border-[#1a2332] bg-[#1a2332] text-white"
                                : "border-gray-200 bg-white text-[#1a2332] hover:bg-gray-50"
                            }`}
                          >
                            <span className="font-semibold">{slot.label}</span>
                            {hasAdjustment && (
                              <span
                                className={`text-[10px] font-medium ${
                                  isSelected
                                    ? "text-white/80"
                                    : slot.adjustmentPercent > 0
                                      ? "text-amber-600"
                                      : "text-emerald-600"
                                }`}
                              >
                                {slot.adjustmentPercent > 0 ? "+" : ""}
                                {slot.adjustmentPercent}% · ${slot.adjustedPrice.toFixed(0)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {selectedSlot && (
                <button
                  onClick={() => setStep(isLoggedIn ? 5 : 4)}
                  className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </motion.div>
          )}

          {/* ── Step 4: Account ── */}
          {effectiveStep === 4 && !isLoggedIn && (
            <motion.div key="s4" {...stepAnim}>
              <div className="rounded-2xl bg-white p-8 text-center shadow-sm sm:p-10">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAFAFA]">
                  <Mail className="h-6 w-6 text-[#1a2332]/30" />
                </div>
                <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332]">Sign in to book</h2>
                <p className="mt-2 text-[13px] text-[#6B7280]">Your selections are saved</p>
                <div className="mt-6 space-y-3">
                  <Link
                    href={`/login?next=${encodeURIComponent(`/book/${provider.slug}?service=${selectedServiceId}`)}`}
                    className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]"
                  >
                    Sign in <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={`/signup?next=${encodeURIComponent(`/book/${provider.slug}?service=${selectedServiceId}`)}`}
                    className="flex h-12 items-center justify-center rounded-xl border border-gray-200 text-[14px] font-semibold text-[#1a2332] transition-colors duration-200 hover:bg-gray-50 active:scale-[0.97] min-h-[44px]"
                  >
                    Create account
                  </Link>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Step 5: Confirm ── */}
          {effectiveStep === 5 && selectedService && selectedSlot && (
            <motion.div key="s5" {...stepAnim}>
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[24px]">
                Confirm booking
              </h2>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3.5 text-[13px] text-red-700"
                >
                  {error}
                </motion.div>
              )}

              <div className="mt-6 space-y-4">
                <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                  <div className="divide-y divide-gray-50">
                    {[
                      { icon: Clock, label: "Service", value: getServiceName(selectedService) },
                      {
                        icon: CalendarDays,
                        label: "Date",
                        value: parseDateYMD(selectedDate).toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "long",
                          day: "numeric",
                        }),
                      },
                      { icon: Clock, label: "Time", value: selectedSlot.label },
                      {
                        icon: MapPin,
                        label: "Location",
                        value:
                          serviceType === "salon_visit"
                            ? `${provider.salon_neighbourhood}`
                            : "Home visit",
                      },
                    ].map(({ icon: Icon, label, value }) => (
                      <div key={label} className="flex items-center gap-3 px-5 py-4">
                        <Icon className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                        <div className="flex-1">
                          <p className="text-[11px] text-[#9CA3AF]">{label}</p>
                          <p className="text-[14px] font-medium text-[#1a2332]">{value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-gray-100 bg-[#FAFAFA] px-5 py-4">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#6B7280]">Service</span>
                      <span className="font-medium text-[#1a2332]">
                        ${Number(selectedService.price).toFixed(2)}
                      </span>
                    </div>
                    {selectedSlot.adjustmentPercent !== 0 && (
                      <div className="mt-2 flex items-center justify-between text-[13px]">
                        <span className="text-[#6B7280]">
                          {selectedSlot.adjustmentPercent > 0 ? "Peak adjustment" : "Discount"}{" "}
                          ({selectedSlot.adjustmentPercent > 0 ? "+" : ""}
                          {selectedSlot.adjustmentPercent}%)
                        </span>
                        <span className="font-medium text-[#1a2332]">
                          {selectedSlot.adjustmentPercent > 0 ? "+" : "-"}$
                          {Math.abs(selectedSlot.adjustedPrice - Number(selectedService.price)).toFixed(2)}
                        </span>
                      </div>
                    )}
                    {getSurcharge() > 0 && (
                      <div className="mt-2 flex items-center justify-between text-[13px]">
                        <span className="text-[#6B7280]">Travel fee</span>
                        <span className="font-medium text-[#1a2332]">${getSurcharge().toFixed(2)}</span>
                      </div>
                    )}
                    <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3">
                      <span className="text-[14px] font-semibold text-[#1a2332]">Total</span>
                      <span className="text-[18px] font-semibold text-[#1a2332]">
                        ${(selectedSlot.adjustedPrice + getSurcharge()).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                {provider.satisfaction_guarantee_active && (
                  <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-4">
                    <Shield className="h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-[13px] font-semibold text-emerald-700">Risk-Free first visit</p>
                      <p className="text-[11px] text-emerald-600/70">
                        Pay what you think is fair if you're not happy
                      </p>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl bg-white p-5 shadow-sm">
                  <label className="mb-2 block text-[13px] font-semibold text-[#1a2332]">
                    Note for your professional
                  </label>
                  <textarea
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    rows={3}
                    maxLength={1000}
                    className="w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 py-3 text-[13px] text-[#1a2332] placeholder:text-[#9CA3AF] focus:border-[#1a2332]/20 focus:bg-white focus:outline-none"
                    placeholder="Special requests, references, preferences…"
                  />
                </div>

                <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm text-[12px] text-[#6B7280]">
                  <CalendarDays className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                  Payment is handled directly with your professional. No card required.
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] disabled:opacity-40 min-h-[44px]"
                >
                  {submitting ? "Sending…" : "Confirm booking"}
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
