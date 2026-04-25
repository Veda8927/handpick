import { Skeleton } from "@/components/ui/skeleton";

export default function ForgotPasswordLoading() {
  return (
    <div className="w-full max-w-lg">
      <div className="rounded-2xl border border-gray-200/60 bg-white p-8 shadow-sm sm:p-10">
        <Skeleton className="mb-5 h-12 w-12 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-2 h-4 w-72" />
        <Skeleton className="mt-1.5 h-4 w-64" />

        <div className="mt-6 space-y-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      </div>

      <Skeleton className="mx-auto mt-6 h-4 w-32" />
    </div>
  );
}
