"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { confirmPasswordReset } from "../actions";
import { createClient } from "@/utils/supabase/client";
import { motion } from "framer-motion";
import { Lock, Eye, EyeOff, AlertCircle, ShieldAlert, Loader2, ArrowLeft } from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const [status, setStatus] = useState<"loading" | "ready" | "invalid">("loading");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const check = async () => {
      const { data } = await supabase.auth.getSession();
      setStatus(data.session ? "ready" : "invalid");
    };
    const timer = setTimeout(check, 200);
    return () => clearTimeout(timer);
  }, []);

  if (status === "loading") {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="w-full max-w-lg"
      >
        <div className="flex flex-col items-center rounded-2xl border border-gray-200/60 bg-white p-10 shadow-sm sm:p-12">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F6F9FC]">
            <Loader2 className="h-5 w-5 animate-spin text-[#1a2332]/60" />
          </div>
          <p className="text-[14px] text-[#6B7280]">Verifying reset link...</p>
        </div>
      </motion.div>
    );
  }

  if (status === "invalid") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg"
      >
        <div className="rounded-2xl border border-gray-200/60 bg-white p-8 shadow-sm sm:p-10">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#FBF3DB]">
            <ShieldAlert className="h-5 w-5 text-[#956400]" />
          </div>
          <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
            Link expired
          </h2>
          <p className="mt-1.5 text-[14px] text-[#6B7280]">
            This reset link is invalid or has expired. Please request a new one.
          </p>
        </div>
        <p className="mt-6 text-center text-[13px] text-[#6B7280]">
          <Link
            href="/forgot-password"
            className="inline-flex items-center gap-1.5 font-semibold text-[#1a2332] transition-colors hover:text-[#1a2332]/80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Request a new link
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
          Choose a new password
        </h2>
        <p className="mb-6 mt-1.5 text-[14px] text-[#6B7280]">
          After you save, you&apos;ll be signed out of other devices.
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

        <form action={confirmPasswordReset} className="space-y-4">
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-[13px] font-medium text-[#1a2332]"
            >
              New password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-gray-400" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                minLength={8}
                className="h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-10 pr-11 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-[#1a2332]/20 focus:bg-white focus:outline-none"
                placeholder="Min. 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center text-[#9CA3AF] transition-colors duration-200 hover:text-[#1a2332]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-[16px] w-[16px]" />
                ) : (
                  <Eye className="h-[16px] w-[16px]" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90"
          >
            Save new password
          </button>
        </form>
      </div>
    </motion.div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
