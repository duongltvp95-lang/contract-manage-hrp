import { Skeleton } from "@/components/ui/skeleton";

/** Khung tải tức thì cho trang Tổng quan khi điều hướng từ menu. */
export default function DashboardLoading() {
  return (
    <div className="space-y-5 p-4 sm:p-6" data-testid="route-loading-skeleton">
      <Skeleton className="h-[88px] w-full rounded-[18px]" />
      <Skeleton className="h-[92px] w-full rounded-[16px]" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-[7.5rem] rounded-[18px]" />
        ))}
      </div>

      <Skeleton className="h-56 rounded-[18px]" />
      <Skeleton className="h-56 rounded-[18px]" />
      <Skeleton className="h-56 rounded-[18px]" />
    </div>
  );
}
