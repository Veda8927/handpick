"use client";

import { APP_CONFIG } from "@/config/app";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, ArrowRight, ClipboardList, Camera, Send } from "lucide-react";
import Navbar from "@/components/shared/navbar";

export default function JoinSuccessPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="flex min-h-[calc(100vh-80px)] items-center justify-center px-4 py-10 sm:py-16 md:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
          className="w-full max-w-lg"
        >
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm sm:p-10">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500">
                <Check className="h-5 w-5 text-white" strokeWidth={3} />
              </div>
            </motion.div>

            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
              Check your email
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-[14px] leading-relaxed text-[#6B7280]">
              Your professional account is ready. If your environment requires email confirmation, use the link we sent you, then sign in to continue with your guided setup.
            </p>

            {/* Next steps */}
            <div className="mt-6 space-y-3 text-left">
              {[
                { icon: ClipboardList, label: "List your services", desc: "Start with pricing and duration" },
                { icon: Camera, label: "Shape your profile", desc: "Add photos, bio, and address details" },
                { icon: Send, label: "Submit for review", desc: "We reply within 24 hours, then unlock the full dashboard" },
              ].map(({ icon: Icon, label, desc }, idx) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + idx * 0.1, duration: 0.2 }}
                  className="flex items-center gap-3 rounded-xl bg-[#FAFAFA] px-4 py-3"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1a2332]/5">
                    <Icon className="h-4 w-4 text-[#1a2332]/40" />
                  </div>
                  <div>
                    <p className="text-[13px] font-medium text-[#1a2332]">{label}</p>
                    <p className="text-[11px] text-[#9CA3AF]">{desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-8 space-y-3">
              <Link
                href="/login"
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.97] min-h-[44px]"
              >
                Go to sign in
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/"
                className="flex h-12 items-center justify-center rounded-xl border border-gray-200 text-[14px] font-medium text-[#1a2332] transition-colors duration-200 hover:bg-gray-50 active:scale-[0.97] min-h-[44px]"
              >
                Back to {APP_CONFIG.name}
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
