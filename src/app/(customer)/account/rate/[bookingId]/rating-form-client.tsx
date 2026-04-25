"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Star, AlertCircle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/shared/navbar";
import { submitRating } from "./actions";

interface RatingFormClientProps {
  bookingId: string;
  providerName: string;
  serviceName: string;
  bookingDate: string;
}

const FEEDBACK = ["Poor", "Not great", "Okay", "Great", "Amazing!"];

export default function RatingFormClient({
  bookingId,
  providerName,
  serviceName,
  bookingDate,
}: RatingFormClientProps) {
  const [stars, setStars] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (stars === 0) return;
    setSubmitting(true);
    setError(null);

    const formData = new FormData();
    formData.set("booking_id", bookingId);
    formData.set("stars", String(stars));
    formData.set("review_text", reviewText);

    const result = await submitRating(formData);
    if (result?.error) {
      setError(result.error);
      setSubmitting(false);
    }
  }

  const activeStar = hoveredStar || stars;

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-10 md:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.25, 1, 0.5, 1] }}
        >
          {/* Header with back button, matching /account/settings */}
          <div className="flex items-center gap-3">
            <Link
              href="/account"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#1a2332]/30 transition-colors hover:bg-gray-100 hover:text-[#1a2332]/60 min-h-[44px] min-w-[44px]"
              aria-label="Back to account"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
                How was your experience?
              </h1>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                {serviceName} with {providerName} on{" "}
                {new Date(bookingDate).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  timeZone: "America/Denver",
                })}
              </p>
            </div>
          </div>

          {error && (
            <motion.div
              id="rating-error"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 p-3.5 text-[13px] text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            {/* Star rating card — matches the rest of the customer account UI */}
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">
                Rating
              </p>
              <div className="mt-4 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHoveredStar(n)}
                    onMouseLeave={() => setHoveredStar(0)}
                    onClick={() => setStars(n)}
                    className="flex h-12 w-12 items-center justify-center rounded-xl transition-transform hover:scale-110 active:scale-95"
                    aria-label={`Rate ${n} star${n === 1 ? "" : "s"}`}
                    aria-describedby={error ? "rating-error" : undefined}
                    aria-pressed={stars === n}
                  >
                    <Star
                      className={`h-9 w-9 transition-colors duration-150 ${
                        n <= activeStar
                          ? "fill-amber-400 text-amber-400"
                          : "fill-gray-100 text-gray-200"
                      }`}
                    />
                  </button>
                ))}
              </div>
              {activeStar > 0 && (
                <motion.p
                  key={activeStar}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 text-[13px] font-medium text-[#6B7280]"
                >
                  {FEEDBACK[activeStar - 1]}
                </motion.p>
              )}
            </div>

            {/* Review text card */}
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <label htmlFor="review-text" className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">
                Review{" "}
                <span className="font-normal normal-case tracking-normal text-[#9CA3AF]">
                  (optional)
                </span>
              </label>
              <textarea
                id="review-text"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={5}
                maxLength={1000}
                aria-invalid={!!error}
                aria-describedby={error ? "rating-error" : undefined}
                className="mt-3 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 py-3 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors focus:border-[#1a2332]/20 focus:bg-white focus:outline-none"
                placeholder="Tell others about your experience…"
              />
              <p className="mt-1 text-right text-[11px] text-[#9CA3AF]">
                {reviewText.length}/1000
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="submit"
                disabled={stars === 0 || submitting}
                className="flex h-12 flex-1 items-center justify-center rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 min-h-[44px]"
              >
                {submitting ? "Submitting…" : "Submit review"}
              </button>
              <Link
                href="/account"
                className="flex h-12 items-center justify-center rounded-xl border border-gray-200 px-5 text-[13px] font-medium text-[#6B7280] transition-colors duration-200 hover:bg-gray-50 hover:text-[#1a2332] min-h-[44px]"
              >
                Skip for now
              </Link>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
