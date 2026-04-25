"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, Mail, Lock, User, AlertTriangle, Trash2, Phone, Bell, LogOut } from "lucide-react";
import { deactivateAccount, deleteAccount, updateAccountSettings, signOut } from "@/app/(auth)/actions";
import Navbar from "@/components/shared/navbar";

interface Props {
  role: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  pendingEmail: string;
  notifyBookingConfirmation: boolean;
  notifyReviewReminder: boolean;
  error?: string;
  message?: string;
}

export default function AccountSettingsClient({
  role,
  firstName,
  lastName,
  email,
  phone,
  pendingEmail,
  notifyBookingConfirmation,
  notifyReviewReminder,
  error,
  message,
}: Props) {
  const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();
  const hasName = fullName.length > 0;
  const displayName = hasName ? fullName : "Name not set";
  const [editingName, setEditingName] = useState(!hasName);
  const [editingEmail, setEditingEmail] = useState(false);
  const [editingPhone, setEditingPhone] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [bookingNotif, setBookingNotif] = useState(notifyBookingConfirmation);
  const [reviewNotif, setReviewNotif] = useState(notifyReviewReminder);
  const displayedEmail = pendingEmail || email;

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-10 md:px-6 lg:px-8">
        {/* Back */}
        <Link href="/account" className="inline-flex items-center gap-1.5 text-[13px] text-[#6B7280] transition-colors duration-200 hover:text-[#1a2332] min-h-[44px]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to bookings
        </Link>

        <h1 className="mt-4 text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">Settings</h1>
        <p className="mt-1 text-[14px] text-[#6B7280]">Manage your account</p>

        {/* Alerts */}
        {error && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-xl border border-red-100 bg-red-50 p-3.5 text-[13px] text-red-700">
            {error}
          </motion.div>
        )}
        {message && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-3.5 text-[13px] text-emerald-700">
            {message}
          </motion.div>
        )}

        {/* Profile section */}
        <section className="mt-8">
          <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">Profile</h2>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm divide-y divide-gray-50">
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <User className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                <div className="min-w-0">
                  <p className="text-[11px] text-[#9CA3AF]">Name</p>
                  <p className={`truncate text-[14px] font-medium ${hasName ? "text-[#1a2332]" : "text-[#9CA3AF]"}`}>
                    {displayName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingName((value) => !value)}
                className="shrink-0 text-[12px] font-medium text-[#6B7280] transition-colors duration-200 hover:text-[#1a2332]"
              >
                {editingName ? "Cancel" : hasName ? "Edit" : "Add"}
              </button>
            </div>

            {editingName && (
              <form action={updateAccountSettings} className="px-5 py-5">
                <input type="hidden" name="email" value={email} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[12px] font-medium text-[#1a2332]">First name</span>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                      <input
                        name="first_name"
                        type="text"
                        required
                        defaultValue={firstName}
                        autoComplete="given-name"
                        placeholder="First name"
                        className="h-11 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-10 pr-3 text-[13px] text-[#1a2332] outline-none transition-colors duration-200 focus:border-[#1a2332]/20 focus:bg-white"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[12px] font-medium text-[#1a2332]">Last name</span>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                      <input
                        name="last_name"
                        type="text"
                        defaultValue={lastName}
                        autoComplete="family-name"
                        placeholder="Last name"
                        className="h-11 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-10 pr-3 text-[13px] text-[#1a2332] outline-none transition-colors duration-200 focus:border-[#1a2332]/20 focus:bg-white"
                      />
                    </div>
                  </label>
                </div>

                <div className="mt-5 flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#1a2332] px-4 py-2.5 text-[13px] font-medium text-white transition-opacity duration-200 hover:opacity-90"
                  >
                    {hasName ? "Save name" : "Add name"}
                  </button>
                </div>
              </form>
            )}

            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#9CA3AF]" />
                <div>
                  <p className="text-[11px] text-[#9CA3AF]">Email</p>
                  <p className="text-[14px] font-medium text-[#1a2332]">{displayedEmail}</p>
                  {pendingEmail && (
                    <p className="mt-1 text-[12px] text-[#6B7280]">
                      Confirmation pending. Check your inbox to finish changing your email.
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingEmail((value) => !value)}
                className="text-[12px] font-medium text-[#6B7280] transition-colors duration-200 hover:text-[#1a2332]"
              >
                {editingEmail ? "Cancel" : "Change"}
              </button>
            </div>

            {editingEmail && (
              <form action={updateAccountSettings} className="px-5 py-5">
                <input type="hidden" name="first_name" value={firstName} />
                <input type="hidden" name="last_name" value={lastName} />
                <label className="block">
                  <span className="mb-1.5 block text-[12px] font-medium text-[#1a2332]">Email</span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                    <input
                      name="email"
                      type="email"
                      required
                      defaultValue={displayedEmail}
                      autoComplete="email"
                      className="h-11 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-10 pr-3 text-[13px] text-[#1a2332] outline-none transition-colors duration-200 focus:border-[#1a2332]/20 focus:bg-white"
                    />
                  </div>
                </label>

                <div className="mt-5 flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#1a2332] px-4 py-2.5 text-[13px] font-medium text-white transition-opacity duration-200 hover:opacity-90"
                  >
                    Save email
                  </button>
                </div>
              </form>
            )}

            {/* Phone */}
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-[#9CA3AF]" />
                <div>
                  <p className="text-[11px] text-[#9CA3AF]">Phone</p>
                  <p className="text-[14px] font-medium text-[#1a2332]">{phone || "Not set"}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingPhone((value) => !value)}
                className="text-[12px] font-medium text-[#6B7280] transition-colors duration-200 hover:text-[#1a2332]"
              >
                {editingPhone ? "Cancel" : phone ? "Edit" : "Add"}
              </button>
            </div>

            {editingPhone && (
              <form action={updateAccountSettings} className="px-5 py-5">
                <input type="hidden" name="first_name" value={firstName} />
                <input type="hidden" name="last_name" value={lastName} />
                <input type="hidden" name="email" value={email} />
                <label className="block">
                  <span className="mb-1.5 block text-[12px] font-medium text-[#1a2332]">Phone number</span>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                    <input
                      name="phone"
                      type="tel"
                      defaultValue={phone}
                      autoComplete="tel"
                      placeholder="(970) 555-0123"
                      className="h-11 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-10 pr-3 text-[13px] text-[#1a2332] outline-none transition-colors duration-200 focus:border-[#1a2332]/20 focus:bg-white"
                    />
                  </div>
                </label>

                <div className="mt-5 flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#1a2332] px-4 py-2.5 text-[13px] font-medium text-white transition-opacity duration-200 hover:opacity-90"
                  >
                    Save phone
                  </button>
                </div>
              </form>
            )}

            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <Lock className="h-4 w-4 text-[#9CA3AF]" />
                <div>
                  <p className="text-[11px] text-[#9CA3AF]">Password</p>
                  <p className="text-[14px] font-medium text-[#1a2332]">••••••••</p>
                </div>
              </div>
              <Link href="/forgot-password" className="text-[12px] font-medium text-[#6B7280] transition-colors duration-200 hover:text-[#1a2332]">
                Change
              </Link>
            </div>
          </div>
        </section>

        {/* Notification preferences */}
        <section className="mt-8">
          <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">Notifications</h2>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm divide-y divide-gray-50">
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <Bell className="h-4 w-4 text-[#9CA3AF]" />
                <div>
                  <p className="text-[14px] font-medium text-[#1a2332]">Booking confirmations</p>
                  <p className="text-[12px] text-[#9CA3AF]">Email when a booking is confirmed</p>
                </div>
              </div>
              <form action={updateAccountSettings}>
                <input type="hidden" name="first_name" value={firstName} />
                <input type="hidden" name="last_name" value={lastName} />
                <input type="hidden" name="email" value={email} />
                <input type="hidden" name="notify_booking_confirmation" value={bookingNotif ? "false" : "true"} />
                <input type="hidden" name="notify_review_reminder" value={String(reviewNotif)} />
                <button
                  type="submit"
                  role="switch"
                  aria-checked={bookingNotif}
                  aria-label="Toggle booking confirmation emails"
                  onClick={() => setBookingNotif(!bookingNotif)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 min-h-[44px] min-w-[44px] focus-visible:ring-2 focus-visible:ring-blue-100 focus-visible:outline-none ${
                    bookingNotif ? "bg-[#1a2332]" : "bg-gray-200"
                  }`}
                >
                  <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-200 ${bookingNotif ? "translate-x-5" : "translate-x-0.5"}`} />
                </button>
              </form>
            </div>

            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#9CA3AF]" />
                <div>
                  <p className="text-[14px] font-medium text-[#1a2332]">Review reminders</p>
                  <p className="text-[12px] text-[#9CA3AF]">Email reminders to leave a review</p>
                </div>
              </div>
              <form action={updateAccountSettings}>
                <input type="hidden" name="first_name" value={firstName} />
                <input type="hidden" name="last_name" value={lastName} />
                <input type="hidden" name="email" value={email} />
                <input type="hidden" name="notify_booking_confirmation" value={String(bookingNotif)} />
                <input type="hidden" name="notify_review_reminder" value={reviewNotif ? "false" : "true"} />
                <button
                  type="submit"
                  role="switch"
                  aria-checked={reviewNotif}
                  aria-label="Toggle review reminder emails"
                  onClick={() => setReviewNotif(!reviewNotif)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 min-h-[44px] min-w-[44px] focus-visible:ring-2 focus-visible:ring-blue-100 focus-visible:outline-none ${
                    reviewNotif ? "bg-[#1a2332]" : "bg-gray-200"
                  }`}
                >
                  <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-200 ${reviewNotif ? "translate-x-5" : "translate-x-0.5"}`} />
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Session */}
        <section className="mt-10">
          <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9CA3AF]">Session</h2>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <form action={signOut}>
              <button
                type="submit"
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors duration-200 hover:bg-gray-50 min-h-[44px]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <LogOut className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#1a2332]">Sign out</p>
                    <p className="text-[12px] text-[#9CA3AF]">End your session on this device</p>
                  </div>
                </div>
                <ArrowLeft className="h-4 w-4 shrink-0 rotate-180 text-[#9CA3AF]" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>

        {/* Danger zone */}
        <section className="mt-10">
          <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-red-400/60">Danger zone</h2>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm divide-y divide-gray-50">
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-[#1a2332]">Deactivate account</p>
                  <p className="text-[12px] text-[#9CA3AF]">Temporarily lock your account</p>
                </div>
              </div>
              <button
                onClick={() => setShowDeactivate(true)}
                data-testid="open-deactivate"
                className="shrink-0 rounded-lg border border-gray-200 px-4 py-2 text-[12px] font-medium text-[#6B7280] transition-colors duration-200 hover:border-gray-300 hover:text-[#1a2332] min-h-[44px]"
              >
                Deactivate
              </button>
            </div>
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <Trash2 className="h-4 w-4 shrink-0 text-red-400" />
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-red-600">Delete permanently</p>
                  <p className="text-[12px] text-[#9CA3AF]">Remove all data after 30 days</p>
                </div>
              </div>
              <button
                onClick={() => setShowDelete(true)}
                data-testid="open-delete"
                disabled={role === "admin"}
                className="shrink-0 rounded-lg border border-red-200 px-4 py-2 text-[12px] font-medium text-red-500 transition-colors duration-200 hover:bg-red-50 disabled:opacity-40 min-h-[44px]"
              >
                Delete
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Deactivate dialog */}
      <AnimatePresence>
        {showDeactivate && (
          <Dialog onClose={() => setShowDeactivate(false)}>
            <h3 className="text-[18px] font-semibold text-[#1a2332]">Deactivate account?</h3>
            <p className="mt-2 text-[14px] text-[#6B7280]">
              You'll be signed out and unable to log in until support reactivates you.
            </p>
            <form action={deactivateAccount} className="mt-5 space-y-4">
              <label className="block">
                <span className="text-[13px] font-medium text-[#1a2332]">Reason (optional)</span>
                <textarea name="reason" rows={3} maxLength={500} placeholder="Help us improve - why are you leaving?" className="mt-1.5 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 py-3 text-[13px] text-[#1a2332] placeholder:text-[#9CA3AF] focus:border-[#1a2332]/20 focus:bg-white focus:outline-none" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowDeactivate(false)} className="rounded-lg border border-gray-200 px-4 py-2.5 text-[13px] font-medium text-[#6B7280] transition-colors duration-200 hover:bg-gray-50 min-h-[44px]">
                  Cancel
                </button>
                <button type="submit" data-testid="confirm-deactivate" className="rounded-lg bg-[#1a2332] px-4 py-2.5 text-[13px] font-medium text-white transition-opacity duration-200 hover:opacity-90 min-h-[44px]">
                  Deactivate
                </button>
              </div>
            </form>
          </Dialog>
        )}
      </AnimatePresence>

      {/* Delete dialog */}
      <AnimatePresence>
        {showDelete && (
          <Dialog onClose={() => setShowDelete(false)}>
            <h3 className="text-[18px] font-semibold text-red-600">Delete account permanently?</h3>
            <p className="mt-2 text-[14px] text-[#6B7280]">
              This schedules deletion in 30 days. Contact support to reverse.
            </p>
            <form action={deleteAccount} className="mt-5 space-y-4">
              <label className="block">
                <span className="text-[13px] font-medium text-[#1a2332]">
                  Type <span className="font-mono font-semibold">DELETE</span> to confirm
                </span>
                <input name="confirmation" type="text" required autoComplete="off" data-testid="delete-confirmation" placeholder="DELETE" className="mt-1.5 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 py-3 text-[13px] text-[#1a2332] placeholder:text-[#9CA3AF] focus:border-red-300 focus:bg-white focus:outline-none" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowDelete(false)} className="rounded-lg border border-gray-200 px-4 py-2.5 text-[13px] font-medium text-[#6B7280] transition-colors duration-200 hover:bg-gray-50 min-h-[44px]">
                  Cancel
                </button>
                <button type="submit" data-testid="confirm-delete" className="rounded-lg bg-red-600 px-4 py-2.5 text-[13px] font-medium text-white transition-opacity duration-200 hover:opacity-90 min-h-[44px]">
                  Delete permanently
                </button>
              </div>
            </form>
          </Dialog>
        )}
      </AnimatePresence>
    </div>
  );
}

function Dialog({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onClick={onClose} className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]" aria-hidden="true" />
      <motion.div initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }} role="dialog" aria-modal="true" className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-md">
        {children}
      </motion.div>
    </>
  );
}
