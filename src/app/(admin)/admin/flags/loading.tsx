import { Skeleton } from "@/components/ui/skeleton";

export default function FlagsLoading() {
  return (
    <div>
      <div className="space-y-2">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-4 w-36" />
      </div>
      <div className="mt-6 flex gap-1 rounded-xl bg-gray-100 p-1">
        <Skeleton className="h-11 flex-1 rounded-lg bg-white" />
        <Skeleton className="h-11 flex-1 rounded-lg bg-white" />
      </div>
      <div className="mt-6 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-white shadow-sm">
            <div className="flex items-start gap-4 border-b border-gray-100 p-5">
              <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3 w-48" />
                <div className="flex gap-3">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-28" />
                </div>
              </div>
            </div>
            <div className="flex gap-2 p-5">
              <Skeleton className="h-10 w-24 rounded-lg" />
              <Skeleton className="h-10 w-24 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
