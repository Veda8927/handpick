import { Skeleton } from "@/components/ui/skeleton";

export default function LoginLoading() {
  return (
    <div className="w-full max-w-lg">
      <div className="rounded-2xl border border-gray-200/60 bg-white p-8 shadow-sm sm:p-10">
        <div className="space-y-2">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-36" />
        </div>

        <div className="mt-8 space-y-3">
          <Skeleton className="mb-4 h-3 w-16 rounded-full" />
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl border border-gray-200/60 bg-[#FAFAFA] p-5">
              <Skeleton className="h-11 w-11 shrink-0 rounded-full bg-white" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-44" />
              </div>
              <Skeleton className="h-4 w-4 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
