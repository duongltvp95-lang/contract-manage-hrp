import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Clock,
  FileText,
  LayoutDashboard,
  Plus,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { cache, Suspense } from "react";

import { ExpiringContracts } from "@/components/dashboard/expiring-contracts";
import { MetricCard } from "@/components/dashboard/metric-card";
import { RecentContracts } from "@/components/dashboard/recent-contracts";
import { UndatedContracts } from "@/components/dashboard/undated-contracts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { formatDateOnly } from "@/lib/format";
import {
  DASHBOARD_LIST_LIMIT,
  expiringWindowBounds,
  getContractMetrics,
  getExpiringContracts,
  getRecentContracts,
  getUndatedContracts,
} from "@/lib/services/dashboard";

/**
 * Dashboard — plan sections 67, 68, 69, 70; W1-WEB-033; Round 48.
 *
 * Four metric cards and three contract tables:
 * 1. Recent Contracts
 * 2. Expiring Contracts (within 90 days)
 * 3. Undated / Indefinite Contracts (needs check in notes)
 */

const getCachedUndatedContracts = cache((organizationId: string) =>
  getUndatedContracts(organizationId, DASHBOARD_LIST_LIMIT),
);

type UndatedResultPromise = ReturnType<typeof getUndatedContracts>;

async function UndatedMetricCard({
  undatedPromise,
}: {
  undatedPromise: UndatedResultPromise;
}) {
  const undated = await undatedPromise;
  const total = undated.ok ? undated.data.total : null;

  return (
    <MetricCard
      testId="metric-undated"
      title="Không xác định thời hạn"
      value={total !== null ? total : "—"}
      badgeText={total !== null && total > 0 ? "Cần kiểm tra" : undefined}
      hint="Chưa có ngày ký / ngày hết hạn"
      tone="warning"
      icon={<AlertTriangle className="h-4 w-4" />}
    />
  );
}

async function DashboardMetricsSection({
  organizationId,
  undatedPromise,
}: {
  organizationId: string;
  undatedPromise: UndatedResultPromise;
}) {
  const metrics = await getContractMetrics(organizationId);

  const failure = !metrics.ok ? metrics : null;
  const window = expiringWindowBounds();

  return (
    <>
      {failure && (
        <Alert variant="destructive">
          <AlertTitle>Không đọc được số liệu tổng quan</AlertTitle>
          <AlertDescription>{failure.message}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          testId="metric-total"
          title="Tổng hợp đồng"
          value={metrics.ok ? metrics.data.total : "—"}
          badgeText={metrics.ok ? `${metrics.data.active} còn hiệu lực` : undefined}
          hint="Không tính hợp đồng đã lưu trữ"
          icon={<FileText className="h-4 w-4" />}
        />
        <MetricCard
          testId="metric-expiring-soon"
          title="Sắp hết hạn"
          value={metrics.ok ? metrics.data.expiringSoon : "—"}
          badgeText="Trong 90 ngày"
          hint={`Từ ${formatDateOnly(window.from)} đến ${formatDateOnly(window.to)}`}
          tone="warning"
          icon={<Clock className="h-4 w-4" />}
        />
        <MetricCard
          testId="metric-expired"
          title="Đã hết hạn"
          value={metrics.ok ? metrics.data.expired : "—"}
          badgeText={metrics.ok && metrics.data.expired > 0 ? "Cần xử lý" : undefined}
          hint={`Ngày hết hạn trước ${formatDateOnly(window.from)}`}
          tone="danger"
          icon={<AlertCircle className="h-4 w-4" />}
        />
        <Suspense fallback={<Skeleton className="h-[7.5rem] rounded-xl" />}>
          <UndatedMetricCard undatedPromise={undatedPromise} />
        </Suspense>
      </div>
    </>
  );
}

async function RecentContractsSection({
  organizationId,
}: {
  organizationId: string;
}) {
  const recent = await getRecentContracts(organizationId, DASHBOARD_LIST_LIMIT);
  return recent.ok ? (
    <RecentContracts contracts={recent.data} />
  ) : (
    <p className="text-sm text-muted-foreground">
      Không tải được danh sách hợp đồng gần đây.
    </p>
  );
}

async function ExpiringContractsSection({
  organizationId,
}: {
  organizationId: string;
}) {
  const expiring = await getExpiringContracts(
    organizationId,
    new Date(),
    DASHBOARD_LIST_LIMIT,
  );
  return expiring.ok ? (
    <ExpiringContracts contracts={expiring.data} />
  ) : (
    <p className="text-sm text-muted-foreground">
      Không tải được danh sách hợp đồng sắp hết hạn.
    </p>
  );
}

async function UndatedContractsBadge({
  undatedPromise,
}: {
  undatedPromise: UndatedResultPromise;
}) {
  const undated = await undatedPromise;
  if (!undated.ok || undated.data.total === null || undated.data.total <= 0) {
    return null;
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300 border border-amber-500/30">
      {undated.data.total} hợp đồng
    </span>
  );
}

async function UndatedContractsSection({
  undatedPromise,
}: {
  undatedPromise: UndatedResultPromise;
}) {
  const undated = await undatedPromise;
  return undated.ok ? (
    <UndatedContracts contracts={undated.data.rows} />
  ) : (
    <p className="text-sm text-muted-foreground">
      Không tải được danh sách hợp đồng cần lưu ý ngày.
    </p>
  );
}

async function DashboardContent() {
  const user = await requireUser();
  const undatedPromise = getCachedUndatedContracts(user.organizationId);

  return (
    <div className="space-y-5 p-4 sm:p-6">
      {/* Hero bar matching bi.hrpartner.vn */}
      <header className="rounded-[18px] border border-border bg-card px-5 py-4 shadow-hrp-card flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-[26px] font-bold tracking-[-0.02em] text-[var(--hrp-navy)]">
              Tổng quan
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Hệ thống ổn định
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Xin chào, <span className="font-semibold text-[var(--hrp-navy)]">{user.fullName ?? user.email}</span> · Theo dõi hợp đồng theo thời gian thực
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden sm:inline-flex items-center gap-1 rounded-full border border-border bg-[var(--hrp-surface-muted)] p-1">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-[0_6px_16px_-6px_hsl(var(--primary))]">
              <LayoutDashboard className="h-3.5 w-3.5" />
              Không gian làm việc
            </span>
            <Link
              href="/contracts"
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-[var(--hrp-navy)]"
            >
              <FileText className="h-3.5 w-3.5" />
              Hợp đồng
            </Link>
            <Link
              href="/partners"
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-[var(--hrp-navy)]"
            >
              <Building2 className="h-3.5 w-3.5" />
              Đối tác
            </Link>
          </div>
          <Button
            asChild
            className="h-9 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-[0_8px_18px_-10px_hsl(var(--primary))] hover:bg-[var(--hrp-primary-hover)]"
          >
            <Link href="/contracts/new">
              <Plus className="h-3.5 w-3.5" />
              Thêm hợp đồng
            </Link>
          </Button>
        </div>
      </header>

      {/* Quick launch bar matching bi.hrpartner.vn */}
      <section
        aria-label="Truy cập nhanh"
        className="rounded-[16px] border border-border bg-card px-5 py-3.5 shadow-hrp-card space-y-2.5"
      >
        <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--hrp-navy)]">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span>Truy cập nhanh</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: "Hợp đồng còn hiệu lực", href: "/contracts" },
            { label: "Sắp hết hạn (90 ngày)", href: "/contracts?preset=expiring90" },
            { label: "Đã hết hạn", href: "/contracts?scope=expired" },
            { label: "Không xác định thời hạn", href: "/contracts?scope=undated" },
            { label: "Chưa có tệp đính kèm", href: "/contracts?scope=no-files" },
            { label: "Danh bạ đối tác", href: "/partners" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center rounded-full border border-border bg-[var(--hrp-surface-muted)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--hrp-navy)] transition-all hover:border-[var(--hrp-primary-soft-border)] hover:bg-[var(--hrp-surface-hover)] hover:-translate-y-px"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <Suspense fallback={<DashboardMetricsSkeleton />}>
        <DashboardMetricsSection
          organizationId={user.organizationId}
          undatedPromise={undatedPromise}
        />
      </Suspense>

      <Card className="rounded-[18px] border border-border shadow-hrp-card bg-card overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 py-4 border-b border-border/60">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[11px] bg-[var(--hrp-primary-soft)] border border-[var(--hrp-primary-soft-border)] text-primary"
            >
              <FileText className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-[15px] font-semibold tracking-tight text-[var(--hrp-navy)]">
                Hợp đồng gần đây
              </CardTitle>
              <p className="text-xs text-muted-foreground truncate">
                Các hợp đồng vừa tạo hoặc mới cập nhật gần nhất
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="h-8 rounded-full border-border bg-card px-3.5 text-xs font-medium text-[var(--hrp-navy)] hover:border-primary hover:bg-[var(--hrp-surface-muted)] gap-1 shrink-0"
          >
            <Link href="/contracts">
              Xem tất cả <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <Suspense fallback={<DashboardRowsSkeleton />}>
            <RecentContractsSection organizationId={user.organizationId} />
          </Suspense>
        </CardContent>
      </Card>

      <Card className="rounded-[18px] border border-border shadow-hrp-card bg-card overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 py-4 border-b border-border/60">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[11px] bg-amber-500/12 border border-amber-500/25 text-amber-700 dark:text-amber-400"
            >
              <Clock className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-[15px] font-semibold tracking-tight text-[var(--hrp-navy)]">
                Hợp đồng sắp hết hạn
              </CardTitle>
              <p className="text-xs text-muted-foreground truncate">
                Danh sách hợp đồng đến hạn trong vòng 90 ngày tới
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="h-8 rounded-full border-border bg-card px-3.5 text-xs font-medium text-[var(--hrp-navy)] hover:border-primary hover:bg-[var(--hrp-surface-muted)] gap-1 shrink-0"
          >
            <Link href="/contracts?preset=expiring90">
              Xem tất cả <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <Suspense fallback={<DashboardRowsSkeleton />}>
            <ExpiringContractsSection organizationId={user.organizationId} />
          </Suspense>
        </CardContent>
      </Card>

      <Card className="rounded-[18px] border border-border shadow-hrp-card bg-card overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 py-4 border-b border-border/60 gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[11px] bg-amber-500/12 border border-amber-500/25 text-amber-700 dark:text-amber-400 mt-0.5"
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-[15px] font-semibold tracking-tight text-[var(--hrp-navy)]">
                  Hợp đồng không xác định thời hạn
                </CardTitle>
                <Suspense fallback={null}>
                  <UndatedContractsBadge undatedPromise={undatedPromise} />
                </Suspense>
              </div>
              <p className="text-xs text-muted-foreground">
                Các hợp đồng chưa có ngày ký, thiếu ngày hết hạn hoặc là hợp đồng vô thời hạn / không giới hạn
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="h-8 rounded-full border-border bg-card px-3.5 text-xs font-medium text-[var(--hrp-navy)] hover:border-amber-600/50 hover:bg-amber-500/10 gap-1 shrink-0"
          >
            <Link href="/contracts?scope=undated">
              Xem tất cả <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <Alert className="rounded-[14px] border-amber-500/30 bg-amber-500/[0.06] text-amber-950 dark:border-amber-800/80 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <AlertTitle className="font-semibold text-amber-950 dark:text-amber-200">
              Cảnh báo: Cần kiểm tra lại điều khoản hiệu lực hợp đồng
            </AlertTitle>
            <AlertDescription className="text-xs sm:text-sm text-amber-900/90 dark:text-amber-300/90 mt-1">
              Danh sách các hợp đồng không có ngày ký, không có ngày hết hạn hoặc không giới hạn thời hạn. Vui lòng kiểm tra lại điều khoản hiệu lực của từng hợp đồng.
            </AlertDescription>
          </Alert>

          <Suspense fallback={<DashboardRowsSkeleton />}>
            <UndatedContractsSection undatedPromise={undatedPromise} />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

function DashboardMetricsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} className="h-[7.5rem] rounded-[18px]" />
      ))}
    </div>
  );
}

function DashboardRowsSkeleton({ rows = DASHBOARD_LIST_LIMIT }: { rows?: number }) {
  return (
    <div className="space-y-3 py-1">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className="h-9 w-full rounded-lg" />
      ))}
    </div>
  );
}

/** Plan section 81 — the dashboard's loading state. */
function DashboardSkeleton() {
  return (
    <div className="space-y-5 p-4 sm:p-6">
      <Skeleton className="h-[88px] w-full rounded-[18px]" />
      <Skeleton className="h-[92px] w-full rounded-[16px]" />

      <DashboardMetricsSkeleton />

      <Skeleton className="h-56 rounded-[18px]" />
      <Skeleton className="h-56 rounded-[18px]" />
      <Skeleton className="h-56 rounded-[18px]" />
    </div>
  );
}
