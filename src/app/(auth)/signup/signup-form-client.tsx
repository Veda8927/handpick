"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { signUp, signInWithGoogle } from "../actions";
import { Suspense } from "react";
import { motion } from "framer-motion";
import { Mail, AlertCircle, CheckCircle2, ArrowRight } from "lucide-react";
import { GoogleIcon } from "@/components/shared/google-icon";
import PasswordInput from "@/components/shared/password-strength";

interface SignupFormProps {
  initialError?: string | null;
  initialMessage?: string | null;
}

function SignupForm({ initialError, initialMessage }: SignupFormProps) {
  const searchParams = useSearchParams();
  const error = initialError ?? searchParams.get("error");
  const message = initialMessage ?? searchParams.get("message");
  const next = searchParams.get("next") ?? "/";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-lg"
    >
      <div className="rounded-2xl border border-gray-200/60 bg-white p-8 shadow-sm sm:p-10">
        <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
          Create account
        </h2>
        <p className="mt-1.5 text-[14px] text-[#6B7280]">
          Join to discover and book professionals
        </p>

        {error && (
          <motion.div
            id="signup-error"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 p-3.5 text-[13px] text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50 p-3.5 text-[13px] text-emerald-700"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{message}</span>
          </motion.div>
        )}

        {/* Email form */}
        <form action={signUp} className="mt-8 space-y-4">
          <input type="hidden" name="next" value={next} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="first_name" className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">First name</label>
              <input
                id="first_name" name="first_name" type="text" required autoComplete="given-name"
                aria-invalid={!!error}
                aria-describedby={error ? "signup-error" : undefined}
                className="h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white focus:outline-none"
                placeholder="First name"
              />
            </div>
            <div>
              <label htmlFor="last_name" className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Last name</label>
              <input
                id="last_name" name="last_name" type="text" required autoComplete="family-name"
                aria-invalid={!!error}
                aria-describedby={error ? "signup-error" : undefined}
                className="h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white focus:outline-none"
                placeholder="Last name"
              />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                id="email" name="email" type="email" required autoComplete="email"
                aria-invalid={!!error}
                aria-describedby={error ? "signup-error" : undefined}
                className="h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-11 pr-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white focus:outline-none"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Password</label>
            <PasswordInput
              id="password"
              name="password"
              required
              ariaInvalid={!!error}
              ariaDescribedBy={error ? "signup-error" : undefined}
            />
          </div>

          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.98] min-h-[44px]"
          >
            Create account
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-7">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-100" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-white px-3 text-[10px] font-medium uppercase tracking-[0.15em] text-[#9CA3AF]">
              or continue with
            </span>
          </div>
        </div>

        {/* Social */}
        <div className="space-y-3">
          <form action={signInWithGoogle}>
            <input type="hidden" name="next" value={next} />
            <button
              type="submit"
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white text-[14px] font-medium text-[#1a2332] transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98] min-h-[44px]"
            >
              <GoogleIcon className="h-[18px] w-[18px]" />
              Continue with Google
            </button>
          </form>

          <button
            type="button"
            className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white text-[14px] font-medium text-[#1a2332] transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98] min-h-[44px]"
          >
            <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
            </svg>
            Continue with Apple
          </button>
        </div>
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.3 }}
        className="mt-6 text-center text-[13px] text-[#6B7280]"
      >
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-[#1a2332] font-semibold transition-colors duration-200 hover:text-[#1a2332]/80">
          Sign in
        </Link>
      </motion.p>
    </motion.div>
  );
}

export default function SignupFormClient({
  initialError,
  initialMessage,
}: SignupFormProps) {
  return (
    <Suspense>
      <SignupForm initialError={initialError} initialMessage={initialMessage} />
    </Suspense>
  );
}
