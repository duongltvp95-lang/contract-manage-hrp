import { Skeleton } from "@/components/ui/skeleton";

/** Khung tải tức thì cho trang Nhật ký quản trị khi điều hướng từ menu. */
export default function AdminLogsLoading() {
  return (
    <div className="space-y-5 p-4 sm:p-6" data-testid="route-loading-skeleton">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 rounded-[18px]" />
      <Skeleton className="h-64 rounded-[18px]" />
    </div>
  );
}
