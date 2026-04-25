"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { requestPasswordReset } from "../actions";
import { Suspense } from "react";
import { motion } from "framer-motion";
import { Mail, Lock, AlertCircle, MailCheck, ArrowLeft } from "lucide-react";

function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const sent = searchParams.get("sent");

  if (sent) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg"
      >
        <div className="rounded-2xl border border-gray-200/60 bg-white p-8 shadow-sm sm:p-10">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#EDF3EC]">
            <MailCheck className="h-5 w-5 text-[#346538]" />
          </div>
          <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
            Check your email
          </h2>
          <p className="mt-1.5 max-w-md text-[14px] leading-relaxed text-[#6B7280]">
            If an account exists for that email, we&apos;ve sent a reset link.
            The link will expire in 1 hour.
          </p>
          <div className="mt-6 rounded-xl border border-gray-100 bg-[#FAFAFA] p-4">
            <p className="text-[13px] text-[#6B7280]">
              Didn&apos;t get anything? Check your spam folder, or{" "}
              <Link
                href="/forgot-password"
                className="font-semibold text-[#1a2332] transition-colors hover:text-[#1a2332]/80"
              >
                try again
              </Link>
              .
            </p>
          </div>
        </div>
        <p className="mt-6 text-center text-[13px] text-[#6B7280]">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-[#1a2332] transition-colors hover:text-[#1a2332]/80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to sign in
          </Link>
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-lg"
    >
      <div className="rounded-2xl border border-gray-200/60 bg-white p-8 shadow-sm sm:p-10">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#F6F9FC]">
          <Lock className="h-5 w-5 text-[#1a2332]/60" />
        </div>
        <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
          Reset your password
        </h2>
        <p className="mb-6 mt-1.5 text-[14px] text-[#6B7280]">
          Enter your email and we&apos;ll send you a link to reset it.
        </p>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        <form action={requestPasswordReset} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-[13px] font-medium text-[#1a2332]"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-gray-400" />
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-10 pr-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-[#1a2332]/20 focus:bg-white focus:outline-none"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90"
          >
            Send reset link
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-[13px] text-[#6B7280]">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-[#1a2332] transition-colors hover:text-[#1a2332]/80"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      </p>
    </motion.div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <ForgotPasswordForm />
    </Suspense>
  );
}
