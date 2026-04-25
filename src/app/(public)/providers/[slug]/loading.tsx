import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/shared/navbar";

export default function ProviderLoading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <div className="mx-auto max-w-5xl px-4 md:px-6 lg:px-8">
        {/* Back */}
        <div className="pt-4">
          <Skeleton className="h-5 w-16" />
        </div>
        {/* Profile card */}
        <div className="mt-4 rounded-xl border border-gray-100 bg-white p-6 sm:p-8">
          <div className="flex items-start gap-5">
            <Skeleton className="h-24 w-24 shrink-0 rounded-2xl" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-56" />
            </div>
          </div>
        </div>
        {/* Photo carousel */}
        <div className="mt-10">
          <Skeleton className="h-4 w-20 mb-4" />
          <div className="flex gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] w-[calc(33%-11px)] min-w-[240px] shrink-0 rounded-xl" />
            ))}
          </div>
        </div>
        {/* Services */}
        <div className="mt-10">
          <Skeleton className="h-4 w-20 mb-4" />
          <div className="rounded-xl border border-gray-100 bg-white divide-y divide-gray-50">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-5">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-10 w-20 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
