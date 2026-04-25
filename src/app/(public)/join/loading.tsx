import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/shared/navbar";

export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-10 md:px-6 lg:px-8">
        <div className="mb-2 space-y-1.5">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-36" />
        </div>

        <Skeleton className="mb-8 h-1 w-full rounded-full" />

        <div className="space-y-2">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-4 w-64" />
        </div>

        <Skeleton className="mt-6 h-12 w-full rounded-xl" />

        <div className="mt-6">
          <Skeleton className="mb-3 h-3 w-32 rounded-full" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="rounded-2xl bg-white p-5 text-center shadow-sm">
                <Skeleton className="mx-auto mb-3 h-11 w-11 rounded-xl" />
                <Skeleton className="mx-auto h-4 w-20" />
                <Skeleton className="mx-auto mt-2 h-3 w-24" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
