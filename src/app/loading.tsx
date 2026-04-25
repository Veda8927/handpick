import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/shared/navbar";

export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero section */}
      <div className="flex min-h-[calc(70vh-64px)] flex-col items-center justify-center px-4 text-center">
        <Skeleton className="h-3 w-32 rounded-full mb-6" />
        <Skeleton className="h-10 w-[280px] sm:w-[400px] mb-3" />
        <Skeleton className="h-8 w-[220px] sm:w-[320px] mb-4" />
        <Skeleton className="h-5 w-[260px] sm:w-[360px] mb-8" />
        {/* Search bar */}
        <Skeleton className="h-14 w-full max-w-md rounded-2xl" />
      </div>

      {/* Category section */}
      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8 pt-10">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-24 shrink-0 rounded-full" />
          ))}
        </div>
        <div className="mt-6 flex gap-4 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[280px] w-[220px] shrink-0 rounded-2xl" />
          ))}
        </div>
      </div>

      {/* Featured section */}
      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8 pt-10 sm:pt-16">
        <Skeleton className="h-8 w-56 mb-6" />
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[340px] w-[220px] shrink-0 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
