"use client";

import {
  AUDIT_ACTION_LABELS,
  AUDIT_TARGET_KIND_LABELS,
} from "@schemas/audit-log";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatAuditSentence } from "@/lib/audit-display";
import { BUSINESS_TIME_ZONE } from "@/lib/business-date";
import type { AuditLogRow } from "@/lib/services/audit-logs";

/**
 * Audit log table — round 3, part 1; round 8, part 2; round 9, part 2.
 *
 * The actor is shown by name (`actorName`, resolved by `listAuditLogs`) rather
 * than a truncated UUID; a missing name becomes "[Người dùng đã xoá]". The
 * detail column is a natural Vietnamese sentence (`formatAuditSentence`) instead
 * of a metadata key/value summary.
 */
export function LogsTable({ rows }: { rows: AuditLogRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground" data-testid="logs-empty">
        Chưa có dòng nhật ký nào khớp bộ lọc.
      </p>
    );
  }

  return (
    <div className="rounded-[14px] border border-border/80 bg-card overflow-x-auto">
      <table className="w-full text-sm" data-testid="logs-table">
        <thead>
          <tr className="border-b border-border bg-[var(--hrp-surface-muted)] text-left">
            <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--hrp-navy)]">Thời gian</th>
            <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--hrp-navy)]">Người thực hiện</th>
            <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--hrp-navy)]">Hành động</th>
            <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--hrp-navy)]">Đối tượng</th>
            <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--hrp-navy)]">Chi tiết</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              data-testid="logs-row"
              className="border-b border-border/65 transition-colors last:border-0 hover:bg-[var(--hrp-selected-bg)]"
            >
              <td className="px-3 py-2 font-mono text-xs">
                {formatAuditLogDateTime(row.createdAt)}
              </td>
              <td className="px-3 py-2">
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="font-medium text-sm text-foreground"
                      title={row.deletedActorId ?? row.actorId}
                    >
                      {row.actorName || row.actorEmail || "[Người dùng đã xoá]"}
                    </span>
                    <Badge variant="outline" className="text-[11px] px-1.5 py-0">
                      {row.actorRole}
                    </Badge>
                    {row.deletedActorId && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        Đã xoá
                      </Badge>
                    )}
                  </div>
                  {row.actorEmail && row.actorName && (
                    <span className="text-xs text-muted-foreground font-mono">
                      {row.actorEmail}
                    </span>
                  )}
                </div>
              </td>
              <td className="px-3 py-2">
                {AUDIT_ACTION_LABELS[row.action] ?? row.action}
              </td>
              <td className="px-3 py-2">
                <span className="font-mono text-xs">
                  {AUDIT_TARGET_KIND_LABELS[row.targetKind] ?? row.targetKind}
                  {row.targetId ? ` · ${row.targetId.slice(0, 8)}…` : ""}
                </span>
              </td>
              <td className="px-3 py-2">
                <span className="break-words text-xs">
                  {formatAuditSentence(row)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function formatAuditLogDateTime(value: string): string {
  return new Date(value).toLocaleString("vi-VN", {
    timeZone: BUSINESS_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/** Skeleton kept here so the page that loads it does not need a separate import. */
export function LogsTableSkeleton() {
  return <Skeleton className="h-64 w-full" />;
}
