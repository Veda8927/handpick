"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, MessageSquare, Send } from "lucide-react";
import { respondToReview } from "./actions";

interface Rating {
  id: string;
  stars: number;
  review_text: string | null;
  provider_response: string | null;
  created_at: string;
  is_visible: boolean;
  users: { full_name: string; avatar_url: string | null };
}

interface ReviewsClientProps {
  ratings: Rating[];
}

function StarRating({ stars }: { stars: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${
            i < stars ? "fill-amber-400 text-amber-400" : "text-gray-200"
          }`}
        />
      ))}
    </div>
  );
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ReviewsClient({ ratings }: ReviewsClientProps) {
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [responseText, setResponseText] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [savedResponses, setSavedResponses] = useState<Record<string, string>>({});

  const avgStars =
    ratings.length > 0
      ? (ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length).toFixed(1)
      : "0";

  async function handleSubmitResponse(ratingId: string) {
    const text = responseText[ratingId]?.trim();
    if (!text) return;

    setSubmitting(ratingId);
    const result = await respondToReview(ratingId, text);
    setSubmitting(null);

    if (!result.error) {
      setSavedResponses((s) => ({ ...s, [ratingId]: text }));
      setRespondingTo(null);
      setResponseText((s) => ({ ...s, [ratingId]: "" }));
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-gray-900 sm:text-3xl">
          Reviews
        </h1>
        <p className="text-sm text-gray-500">
          {ratings.length} review{ratings.length !== 1 ? "s" : ""}
          {ratings.length > 0 && <> &middot; {avgStars} average</>}
        </p>
      </div>

      <div className="mt-6 space-y-4">
        {ratings.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <Star className="mx-auto mb-3 h-8 w-8 text-gray-300" />
            <p className="text-sm font-semibold text-gray-900">No reviews yet</p>
            <p className="mt-1 text-sm text-gray-500">
              Reviews from customers will appear here
            </p>
          </div>
        ) : (
          ratings.map((rating, i) => {
            const existingResponse =
              savedResponses[rating.id] ?? rating.provider_response;
            const isResponding = respondingTo === rating.id;

            return (
              <motion.div
                key={rating.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: i * 0.03 }}
                className="rounded-2xl bg-white shadow-sm"
              >
                <div className="p-5">
                  {/* Customer info and rating */}
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-base font-semibold text-gray-900">
                        {rating.users.full_name}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <StarRating stars={rating.stars} />
                        <span className="text-xs text-gray-500">
                          {formatDate(rating.created_at)}
                        </span>
                      </div>
                    </div>
                    {!rating.is_visible && (
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-500">
                        Hidden
                      </span>
                    )}
                  </div>

                  {/* Review text */}
                  {rating.review_text && (
                    <p className="mt-3 text-sm leading-relaxed text-gray-500">
                      {rating.review_text}
                    </p>
                  )}

                  {/* Existing response */}
                  {existingResponse && (
                    <div className="mt-4 rounded-lg bg-gray-50 p-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Your response
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-gray-900">
                        {existingResponse}
                      </p>
                    </div>
                  )}

                  {/* Respond button or form */}
                  {!existingResponse && (
                    <div className="mt-4">
                      <AnimatePresence mode="wait">
                        {isResponding ? (
                          <motion.div
                            key="form"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.15 }}
                            className="space-y-2"
                          >
                            <textarea
                              value={responseText[rating.id] ?? ""}
                              onChange={(e) =>
                                setResponseText((s) => ({
                                  ...s,
                                  [rating.id]: e.target.value,
                                }))
                              }
                              placeholder="Write your response..."
                              rows={3}
                              className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-900/25 focus:border-[#1a2332]/20 focus:outline-none"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSubmitResponse(rating.id)}
                                disabled={
                                  !responseText[rating.id]?.trim() ||
                                  submitting === rating.id
                                }
                                className="flex min-h-[44px] items-center gap-2 rounded-lg bg-gray-900 px-4 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90 disabled:opacity-50"
                              >
                                {submitting === rating.id ? (
                                  "Saving..."
                                ) : (
                                  <>
                                    <Send className="h-3.5 w-3.5" />
                                    Submit response
                                  </>
                                )}
                              </button>
                              <button
                                onClick={() => setRespondingTo(null)}
                                className="flex min-h-[44px] items-center rounded-lg px-4 text-sm font-semibold text-gray-500 transition-colors duration-200 hover:text-gray-900"
                              >
                                Cancel
                              </button>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.button
                            key="button"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            onClick={() => setRespondingTo(rating.id)}
                            className="flex min-h-[44px] items-center gap-2 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-900 transition-colors duration-200 hover:bg-gray-200"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Respond
                          </motion.button>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </motion.div>
  );
}
