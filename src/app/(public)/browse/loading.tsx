import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/shared/navbar";

export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
        <div className="flex gap-8 pt-8 pb-16 sm:pt-10 sm:pb-20">
          {/* Sidebar - desktop only */}
          <aside className="hidden lg:block w-[250px] shrink-0 space-y-6">
            <Skeleton className="h-5 w-20 mb-3" />
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-lg" />
            ))}
            <Skeleton className="h-5 w-24 mt-6 mb-3" />
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-lg" />
            ))}
          </aside>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Search bar */}
            <Skeleton className="h-11 w-full rounded-xl mb-5" />

            {/* Mobile filter pills */}
            <div className="flex gap-2 mb-5 lg:hidden overflow-hidden">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-20 shrink-0 rounded-full" />
              ))}
            </div>

            {/* Result count */}
            <Skeleton className="h-4 w-32 mb-4" />

            {/* 2-column card grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[200px] rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
