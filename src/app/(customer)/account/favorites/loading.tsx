import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/shared/navbar";
import Footer from "@/components/shared/footer";

export default function FavoritesLoading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10 md:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="space-y-1.5">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-xl border border-gray-100 bg-white">
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="p-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                  <Skeleton className="h-5 w-32" />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className="mt-3 h-10 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <Footer />
    </div>
  );
}
