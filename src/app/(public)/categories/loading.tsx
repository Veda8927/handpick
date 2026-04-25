import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/shared/navbar";

export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 md:px-6 lg:px-8">
        <div className="flex gap-8 pt-8 pb-16 sm:pt-10 sm:pb-20">
          {/* Sidebar skeleton */}
          <aside className="hidden w-[250px] shrink-0 lg:block">
            <Skeleton className="h-4 w-20 mb-4" />
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-11 w-full rounded-2xl" />
              ))}
            </div>
          </aside>

          {/* Main content skeleton */}
          <div className="min-w-0 flex-1">
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64 mb-6" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-xl border border-gray-100">
                  <Skeleton className="aspect-[3/2] w-full" />
                  <div className="p-4">
                    <Skeleton className="h-5 w-32 mb-2" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
