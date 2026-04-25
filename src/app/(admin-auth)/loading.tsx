import { Skeleton } from "@/components/ui/skeleton";

export default function AdminAuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#1a2332] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Skeleton className="mx-auto mb-4 h-12 w-12 rounded-xl bg-white/10" />
          <Skeleton className="mx-auto h-8 w-36 bg-white/10" />
          <Skeleton className="mx-auto mt-2 h-3 w-24 bg-white/10" />
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-8">
          <Skeleton className="mb-6 h-6 w-28 bg-white/10" />
          <div className="space-y-4">
            <Skeleton className="h-12 w-full rounded-xl bg-white/10" />
            <Skeleton className="h-12 w-full rounded-xl bg-white/10" />
            <Skeleton className="h-12 w-full rounded-xl bg-white/10" />
          </div>
        </div>
      </div>
    </div>
  );
}
