"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Shield, Ban, CheckCircle, Clock, UserX } from "lucide-react";
import { resolveFlag, suspendProvider, resolveMisuseFlag } from "./actions";

interface FlaggedProvider {
  id: string;
  slug: string;
  status: string;
  cancellation_strikes: number;
  response_rate_percent: number | null;
  satisfaction_guarantee_active: boolean;
  admin_notes: string | null;
  created_at: string;
  users: { full_name: string; email: string; avatar_url: string | null };
}

interface MisuseFlaggedBooking {
  id: string;
  starts_at: string;
  status: string;
  misuse_flag_raised: boolean;
  misuse_flag_notes: string | null;
  satisfaction_guarantee_used: boolean;
  agreed_price: number;
  providers: { id: string; slug: string; users: { full_name: string } };
  users: { full_name: string };
}

interface FlagsClientProps {
  flaggedProviders: FlaggedProvider[];
  misuseFlaggedBookings: MisuseFlaggedBooking[];
}

const TABS = [
  { key: "providers", label: "Provider flags", icon: AlertTriangle },
  { key: "misuse", label: "Guarantee misuse", icon: Shield },
] as const;

export default function FlagsClient({ flaggedProviders, misuseFlaggedBookings }: FlagsClientProps) {
  const [tab, setTab] = useState<"providers" | "misuse">("providers");
  const [actionState, setActionState] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<Record<string, string>>({});
  const [suspendReason, setSuspendReason] = useState<Record<string, string>>({});
  const [showSuspendInput, setShowSuspendInput] = useState<Record<string, boolean>>({});

  function setError(id: string, message: string | null) {
    setActionError((s) => {
      const next = { ...s };
      if (message) next[id] = message;
      else delete next[id];
      return next;
    });
  }

  async function handleResolve(providerId: string) {
    setError(providerId, null);
    setActionState((s) => ({ ...s, [providerId]: "resolving" }));
    const result = await resolveFlag(providerId);
    if (result.error) {
      setActionState((s) => ({ ...s, [providerId]: "" }));
      setError(providerId, result.error);
      return;
    }
    setActionState((s) => ({ ...s, [providerId]: "resolved" }));
  }

  async function handleSuspend(providerId: string) {
    const reason = suspendReason[providerId]?.trim();
    if (!reason) {
      setError(providerId, "Enter a reason before suspending.");
      return;
    }
    const confirmed = window.confirm(
      "Suspend this provider? This will sign them out of every device immediately and deactivate their account until you restore it."
    );
    if (!confirmed) return;
    setError(providerId, null);
    setActionState((s) => ({ ...s, [providerId]: "suspending" }));
    const result = await suspendProvider(providerId, reason);
    if (result.error) {
      setActionState((s) => ({ ...s, [providerId]: "" }));
      setError(providerId, result.error);
      return;
    }
    setActionState((s) => ({ ...s, [providerId]: "suspended" }));
  }

  async function handleResolveMisuse(bookingId: string) {
    setError(bookingId, null);
    setActionState((s) => ({ ...s, [bookingId]: "resolving" }));
    const result = await resolveMisuseFlag(bookingId);
    if (result.error) {
      setActionState((s) => ({ ...s, [bookingId]: "" }));
      setError(bookingId, result.error);
      return;
    }
    setActionState((s) => ({ ...s, [bookingId]: "resolved" }));
  }

  function getFlagType(provider: FlaggedProvider): { label: string; color: string } {
    if (provider.status === "suspended") {
      return { label: "Suspended", color: "bg-red-50 text-red-600" };
    }
    if (provider.cancellation_strikes >= 3) {
      return { label: "Excessive cancellations", color: "bg-red-50 text-red-600" };
    }
    if (provider.cancellation_strikes > 0) {
      return { label: "Cancellation strikes", color: "bg-amber-50 text-amber-700" };
    }
    if (provider.response_rate_percent != null && provider.response_rate_percent < 50) {
      return { label: "Slow response", color: "bg-orange-50 text-orange-600" };
    }
    return { label: "Flagged", color: "bg-gray-100 text-gray-600" };
  }

  const totalFlags = flaggedProviders.length + misuseFlaggedBookings.length;

  return (
    <div>
      <div className="space-y-1">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">Flagged Accounts</h1>
        <p className="text-[13px] text-[#6B7280]">
          {totalFlags} flag{totalFlags !== 1 ? "s" : ""} requiring attention
        </p>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-1 rounded-xl bg-gray-100 p-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const isActive = tab === t.key;
          const count = t.key === "providers" ? flaggedProviders.length : misuseFlaggedBookings.length;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key as "providers" | "misuse")}
              className={`relative flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-[13px] font-medium transition-colors duration-200 ${
                isActive ? "bg-white text-[#1a2332] shadow-sm" : "text-[#6B7280] hover:text-[#1a2332]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              {count > 0 && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                  isActive ? "bg-[#1a2332] text-white" : "bg-gray-200 text-gray-500"
                }`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Provider flags */}
      <AnimatePresence mode="wait">
        {tab === "providers" && (
          <motion.div
            key="providers"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="mt-6 space-y-4"
          >
            {flaggedProviders.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
                <CheckCircle className="mx-auto mb-3 h-8 w-8 text-emerald-400" />
                <p className="text-[14px] font-semibold text-[#1a2332]">All clear</p>
                <p className="mt-1 text-[13px] text-[#6B7280]">No provider flags at this time</p>
              </div>
            ) : (
              flaggedProviders.map((provider) => {
                const flagType = getFlagType(provider);
                const state = actionState[provider.id];
                const showInput = showSuspendInput[provider.id];

                return (
                  <motion.div
                    key={provider.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl bg-white shadow-sm"
                  >
                    <div className="flex items-start gap-4 border-b border-gray-100 p-5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-[15px] font-semibold text-[#1a2332]">
                            {provider.users.full_name}
                          </h3>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${flagType.color}`}>
                            {flagType.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#6B7280]">{provider.users.email}</p>
                        <div className="mt-2 flex flex-wrap gap-3 text-[12px] text-[#6B7280]">
                          <span className="flex items-center gap-1">
                            <Ban className="h-3 w-3" />
                            {provider.cancellation_strikes} strike{provider.cancellation_strikes !== 1 ? "s" : ""}
                          </span>
                          {provider.response_rate_percent != null && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {provider.response_rate_percent}% response rate
                            </span>
                          )}
                          <span className="text-[#1a2332]/25">/{provider.slug}</span>
                        </div>
                        {provider.admin_notes && (
                          <p className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-[12px] text-[#6B7280]">
                            {provider.admin_notes}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="p-5">
                      {state === "resolved" ? (
                        <p className="flex items-center gap-2 text-[13px] font-medium text-emerald-600">
                          <CheckCircle className="h-4 w-4" /> Flag resolved
                        </p>
                      ) : state === "suspended" ? (
                        <p className="flex items-center gap-2 text-[13px] font-medium text-red-600">
                          <UserX className="h-4 w-4" /> Provider suspended
                        </p>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleResolve(provider.id)}
                              disabled={state === "resolving"}
                              className="flex h-10 items-center gap-2 rounded-lg bg-emerald-50 px-4 text-[13px] font-medium text-emerald-700 transition-colors duration-200 hover:bg-emerald-100 disabled:opacity-50 min-h-[44px]"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              {state === "resolving" ? "Resolving..." : "Resolve"}
                            </button>
                            <button
                              onClick={() => setShowSuspendInput((s) => ({ ...s, [provider.id]: !s[provider.id] }))}
                              className="flex h-10 items-center gap-2 rounded-lg bg-red-50 px-4 text-[13px] font-medium text-red-600 transition-colors duration-200 hover:bg-red-100 min-h-[44px]"
                            >
                              <UserX className="h-3.5 w-3.5" />
                              Suspend
                            </button>
                          </div>
                          {showInput && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              className="flex gap-2"
                            >
                              <input
                                type="text"
                                value={suspendReason[provider.id] ?? ""}
                                onChange={(e) => setSuspendReason((s) => ({ ...s, [provider.id]: e.target.value }))}
                                placeholder="Reason for suspension..."
                                className="h-10 flex-1 rounded-lg border border-gray-200 px-3 text-[13px] text-[#1a2332] placeholder:text-[#1a2332]/25 focus:border-red-300 focus:outline-none"
                              />
                              <button
                                onClick={() => handleSuspend(provider.id)}
                                disabled={!suspendReason[provider.id]?.trim() || state === "suspending"}
                                className="flex h-10 items-center gap-1 rounded-lg bg-red-600 px-4 text-[13px] font-medium text-white transition-opacity duration-200 hover:opacity-90 disabled:opacity-50 min-h-[44px]"
                              >
                                {state === "suspending" ? "Suspending..." : "Confirm"}
                              </button>
                            </motion.div>
                          )}
                          {actionError[provider.id] && (
                            <div className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              <span>{actionError[provider.id]}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </motion.div>
        )}

        {/* Misuse flags */}
        {tab === "misuse" && (
          <motion.div
            key="misuse"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="mt-6 space-y-4"
          >
            {misuseFlaggedBookings.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
                <CheckCircle className="mx-auto mb-3 h-8 w-8 text-emerald-400" />
                <p className="text-[14px] font-semibold text-[#1a2332]">No misuse reports</p>
                <p className="mt-1 text-[13px] text-[#6B7280]">No satisfaction guarantee misuse flags</p>
              </div>
            ) : (
              misuseFlaggedBookings.map((booking) => {
                const state = actionState[booking.id];

                return (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl bg-white shadow-sm"
                  >
                    <div className="flex items-start gap-4 border-b border-gray-100 p-5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50">
                        <Shield className="h-5 w-5 text-red-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-[15px] font-semibold text-[#1a2332]">
                            Guarantee misuse report
                          </h3>
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                            Suspicious
                          </span>
                        </div>
                        <div className="mt-2 space-y-1 text-[12px] text-[#6B7280]">
                          <p>Customer: {booking.users.full_name}</p>
                          <p>Provider: {booking.providers.users.full_name}</p>
                          <p>
                            Booking: {new Date(booking.starts_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Denver" })}
                            {" "}&middot; ${Number(booking.agreed_price).toFixed(0)}
                          </p>
                        </div>
                        {booking.misuse_flag_notes && (
                          <p className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-[12px] text-[#6B7280]">
                            {booking.misuse_flag_notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 p-5">
                      {state === "resolved" ? (
                        <p className="flex items-center gap-2 text-[13px] font-medium text-emerald-600">
                          <CheckCircle className="h-4 w-4" /> Flag resolved
                        </p>
                      ) : (
                        <button
                          onClick={() => handleResolveMisuse(booking.id)}
                          disabled={state === "resolving"}
                          className="flex h-10 items-center gap-2 rounded-lg bg-emerald-50 px-4 text-[13px] font-medium text-emerald-700 transition-colors duration-200 hover:bg-emerald-100 disabled:opacity-50 min-h-[44px]"
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                          {state === "resolving" ? "Resolving..." : "Resolve flag"}
                        </button>
                      )}
                      {actionError[booking.id] && (
                        <div className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{actionError[booking.id]}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
