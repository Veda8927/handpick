import { Skeleton } from "@/components/ui/skeleton";

export default function ServicesLoading() {
  return (
    <div>
      <div className="space-y-2">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="mt-6 rounded-2xl bg-white shadow-sm divide-y divide-gray-50">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between px-5 py-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-5 w-12" />
              <Skeleton className="h-9 w-16 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
