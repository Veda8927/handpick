"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, AlertCircle, ArrowRight, Shield } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { adminSignIn } from "@/lib/admin-auth";

interface AdminLoginFormProps {
  initialError?: string | null;
}

function AdminLoginForm({ initialError }: AdminLoginFormProps) {
  const searchParams = useSearchParams();
  const error = initialError ?? searchParams.get("error");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-[#1a2332] px-4 py-12"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
            <Shield className="h-6 w-6 text-white/60" />
          </div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-white sm:text-[28px]">
            {APP_CONFIG.name}
          </h1>
          <p className="mt-1 text-[13px] text-white/40">Administration</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-[13px] text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          <form action={adminSignIn} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium text-white/60">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/20" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  className="h-12 w-full rounded-xl border border-white/10 bg-white/5 pl-11 pr-4 text-[14px] text-white placeholder:text-white/20 transition-colors duration-200 focus:border-white/20 focus:bg-white/10 focus:outline-none"
                  placeholder="Email address"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-[13px] font-medium text-white/60">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/20" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  minLength={8}
                  className="h-12 w-full rounded-xl border border-white/10 bg-white/5 pl-11 pr-11 text-[14px] text-white placeholder:text-white/20 transition-colors duration-200 focus:border-white/20 focus:bg-white/10 focus:outline-none"
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/20 transition-colors duration-200 hover:text-white/40 min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-[14px] font-semibold text-[#1a2332] transition-opacity duration-200 hover:opacity-90 active:scale-[0.98] min-h-[44px]"
            >
              Sign in
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-[11px] text-white/20">
          This portal is for authorized administrators only.
        </p>
      </motion.div>
    </div>
  );
}

export default function AdminLoginFormClient({
  initialError,
}: AdminLoginFormProps) {
  return (
    <Suspense>
      <AdminLoginForm initialError={initialError} />
    </Suspense>
  );
}
