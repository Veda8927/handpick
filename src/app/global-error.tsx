"use client";

export default function GlobalError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen items-center justify-center px-5">
          <div className="text-center">
            <h1 className="text-[24px] font-semibold text-[#1a2332]">Something went wrong</h1>
            <p className="mt-2 text-[14px] text-[#6B7280]">An unexpected error occurred.</p>
            <button
              onClick={reset}
              className="mt-6 rounded-xl bg-[#1a2332] px-6 py-3 text-[14px] font-semibold text-white transition-all hover:bg-[#2a3442]"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
