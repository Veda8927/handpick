import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/shared/navbar";

export default function ConfirmationLoading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <div className="mx-auto flex max-w-xl items-center justify-center px-5 py-16 sm:px-8">
        <div className="w-full rounded-xl border border-gray-100 bg-white p-8 text-center sm:p-10 space-y-4">
          <Skeleton className="mx-auto h-16 w-16 rounded-full" />
          <Skeleton className="mx-auto h-7 w-48" />
          <Skeleton className="mx-auto h-4 w-72" />
          <div className="mt-6 space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
