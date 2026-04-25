"use client";

import { motion } from "framer-motion";

export default function AdminError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center max-w-md"
      >
        <h2 className="text-2xl font-semibold text-[#1a2332] mb-3">
          Admin panel error
        </h2>
        <p className="text-gray-600 mb-6">
          Something went wrong loading this admin page. Please try again.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-6 py-3 bg-[#1B6CA8] text-white rounded-lg font-semibold hover:bg-[#15567f] transition-colors min-h-[44px]"
          >
            Try again
          </button>
          <a
            href="/admin"
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors min-h-[44px] inline-flex items-center"
          >
            Back to admin
          </a>
        </div>
      </motion.div>
    </div>
  );
}
