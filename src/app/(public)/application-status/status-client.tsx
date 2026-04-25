"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Clock3, LogOut } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import Navbar from "@/components/shared/navbar";

interface Props {
  fullName: string;
  status: string;
  adminNotes: string | null;
}

export default function ApplicationStatusClient({
  fullName,
  status,
  adminNotes,
}: Props) {
  const firstName = fullName.split(" ")[0] || "there";
  const isRejected = status === "rejected";
  const isSuspended = status === "suspended";

  const heading = isRejected
    ? `Your application was declined, ${firstName}.`
    : isSuspended
    ? `Your application is paused, ${firstName}.`
    : `Your profile is in review, ${firstName}.`;

  const subheading = isRejected
    ? "The review team was unable to approve your application."
    : isSuspended
    ? "We will contact you with the next steps."
    : "No action is needed right now. We will email you once an admin verifies your account.";

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Navbar />
      <div className="mx-auto flex min-h-[calc(100vh-72px)] max-w-xl items-center px-4 py-8 md:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="w-full"
        >
          <div className="rounded-lg border border-gray-200 bg-white p-6 text-center sm:p-8">
            <div
              className={`mx-auto flex h-12 w-12 items-center justify-center rounded-lg ${
                isRejected || isSuspended ? "bg-[#FFF5F1]" : "bg-gray-50"
              }`}
            >
              {isRejected || isSuspended ? (
                <AlertTriangle className="h-5 w-5 text-[#C75B39]" />
              ) : (
                <Clock3 className="h-5 w-5 text-[#1a2332]" />
              )}
            </div>

            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-[#9CA3AF]">
              {isRejected ? "Decision made" : isSuspended ? "Paused" : "In review"}
            </p>
            <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
              {heading}
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-[14px] leading-[1.7] text-[#6B7280]">
              {subheading}
            </p>

            {adminNotes && (
              <div className="mt-6 rounded-lg border border-[#F0E1B8] bg-[#FFF8EB] p-4 text-left">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#B76100]">
                  Notes from review
                </p>
                <p className="mt-2 text-[13px] leading-[1.7] text-[#4F5662]">
                  {adminNotes}
                </p>
              </div>
            )}

            <div className="mt-7 border-t border-gray-100 pt-5">
              <form action={signOut}>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center gap-2 text-[13px] font-medium text-[#6B7280] transition-colors hover:text-[#1a2332]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
