"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn, signInWithApple, signInWithGoogle } from "../actions";
import { Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight, User, Briefcase } from "lucide-react";
import { GoogleIcon } from "@/components/shared/google-icon";

interface LoginFormProps {
  initialError?: string | null;
  initialMessage?: string | null;
}

function LoginForm({ initialError, initialMessage }: LoginFormProps) {
  const searchParams = useSearchParams();
  const error = initialError ?? searchParams.get("error");
  const message = initialMessage ?? searchParams.get("message");
  const next = searchParams.get("next") ?? "/";
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"customer" | "professional" | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-lg"
    >
      <div className="rounded-2xl border border-gray-200/60 bg-white p-8 shadow-sm sm:p-10">
        {/* Title */}
        <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
          Welcome
        </h2>
        <p className="mt-1.5 text-[14px] text-[#6B7280]">
          Sign in to continue
        </p>

        {/* Alerts */}
        {error && (
          <motion.div
            id="login-error"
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

        {/* Step 1: Role selection */}
        <AnimatePresence mode="wait">
          {role === null ? (
            <motion.div
              key="role-select"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="mt-8 space-y-3"
            >
              <p className="mb-4 text-[12px] font-medium uppercase tracking-[0.15em] text-[#6B7280]">
                I am a
              </p>

              <button
                onClick={() => setRole("customer")}
                className="group flex w-full items-center gap-4 rounded-xl border border-gray-200/60 bg-[#FAFAFA] p-5 text-left transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 min-h-[44px]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm">
                  <User className="h-5 w-5 text-[#1a2332]/50" />
                </div>
                <div className="flex-1">
                  <span className="block text-[15px] font-medium text-[#1a2332]">Customer</span>
                  <span className="block text-[12px] text-[#6B7280]">Book professionals and services</span>
                </div>
                <ArrowRight className="h-4 w-4 text-[#9CA3AF] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#6B7280]" />
              </button>

              <button
                onClick={() => setRole("professional")}
                className="group flex w-full items-center gap-4 rounded-xl border border-gray-200/60 bg-[#FAFAFA] p-5 text-left transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 min-h-[44px]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm">
                  <Briefcase className="h-5 w-5 text-[#1a2332]/50" />
                </div>
                <div className="flex-1">
                  <span className="block text-[15px] font-medium text-[#1a2332]">Professional</span>
                  <span className="block text-[12px] text-[#6B7280]">Manage your services and bookings</span>
                </div>
                <ArrowRight className="h-4 w-4 text-[#9CA3AF] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#6B7280]" />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="login-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8"
            >
              {/* Role indicator + back */}
              <button
                onClick={() => setRole(null)}
                className="mb-6 flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.15em] text-[#6B7280] transition-colors duration-200 hover:text-[#1a2332] min-h-[44px]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAFAFA]">
                  {role === "customer" ? <User className="h-3 w-3" /> : <Briefcase className="h-3 w-3" />}
                </span>
                {role === "customer" ? "Customer" : "Professional"}
                <span className="text-[#9CA3AF] ml-1">· Change</span>
              </button>

              {/* Email form first */}
              <form action={signIn} className="space-y-4">
                <input type="hidden" name="next" value={next} key={`next-${next}-${role}`} />
                <input type="hidden" name="portal" value={role} />

                <div>
                  <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      aria-invalid={!!error}
                      aria-describedby={error ? "login-error" : undefined}
                      className="h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-11 pr-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white focus:outline-none"
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      minLength={8}
                      aria-invalid={!!error}
                      aria-describedby={error ? "login-error" : undefined}
                      className="h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-11 pr-11 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white focus:outline-none"
                      placeholder="Min. 8 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition-colors duration-200 hover:text-[#6B7280] min-h-[44px] min-w-[44px] flex items-center justify-center"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Link href="/forgot-password" className="text-[13px] font-medium text-[#6B7280] transition-colors duration-200 hover:text-[#1a2332]">
                    Forgot password?
                  </Link>
                </div>

                <button
                  type="submit"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.98] min-h-[44px]"
                >
                  Sign in
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {role === "customer" ? (
                <>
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

                    <form action={signInWithApple}>
                      <input type="hidden" name="next" value={next} />
                      <button
                        type="submit"
                        className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white text-[14px] font-medium text-[#1a2332] transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98] min-h-[44px]"
                      >
                        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                        </svg>
                        Continue with Apple
                      </button>
                    </form>
                  </div>
                </>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer links */}
      {role !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.3 }}
          className="mt-6 space-y-2 text-center text-[13px] text-[#6B7280]"
        >
          <p>
            {role === "professional" ? (
              <>
                No professional account?{" "}
                <Link href="/join" className="font-semibold text-[#1a2332] transition-colors duration-200 hover:text-[#1a2332]/80">
                  Apply to join
                </Link>
              </>
            ) : (
              <>
                No account?{" "}
                <Link href={`/signup${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-[#1a2332] transition-colors duration-200 hover:text-[#1a2332]/80">
                  Create one
                </Link>
              </>
            )}
          </p>
        </motion.div>
      )}

      {/* Admin portal link */}
      <div className="mt-4 flex items-center justify-center text-[11px] text-[#9CA3AF]">
        <Link href="/admin/login" className="font-medium text-[#6B7280] transition-colors hover:text-[#1a2332]">Admin portal</Link>
      </div>
    </motion.div>
  );
}

export default function LoginFormClient({
  initialError,
  initialMessage,
}: LoginFormProps) {
  return (
    <Suspense>
      <LoginForm initialError={initialError} initialMessage={initialMessage} />
    </Suspense>
  );
}
