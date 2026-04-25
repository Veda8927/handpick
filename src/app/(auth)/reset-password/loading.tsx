import { Skeleton } from "@/components/ui/skeleton";

export default function ResetPasswordLoading() {
  return (
    <div className="w-full max-w-lg">
      <div className="flex flex-col items-center rounded-2xl border border-gray-200/60 bg-white p-10 shadow-sm sm:p-12">
        <Skeleton className="mb-4 h-12 w-12 rounded-full" />
        <Skeleton className="h-4 w-40" />
      </div>
    </div>
  );
}
