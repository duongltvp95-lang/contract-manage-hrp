"use client";

import { businessDate } from "@/lib/business-date";

import { AlertCircle, ArrowLeft, CalendarPlus, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ContractActionsMenu } from "@/components/contracts/archive-contract-dialog";
import { DeleteContractButton } from "@/components/contracts/delete-contract-button";
import { EditContractSheet } from "@/components/contracts/edit-contract-sheet";
import { RenewContractDialog } from "@/components/contracts/renew-contract-dialog";
import { UnarchiveContractButton } from "@/components/contracts/unarchive-contract-button";
import type { SelectableFile } from "@/components/documents/document-selector";
import { DocumentViewer } from "@/components/documents/document-viewer";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatDateOnly, formatDateTime, formatDuration, formatExpiryHint } from "@/lib/format";
import { partnerDisplayName } from "@/lib/partner-display";
import type { PartnerRow } from "@/lib/services/partners";
import type { ViewUrl } from "@/lib/view-url";
import { cn } from "@/lib/utils";

/**
 * Contract detail — plan sections 54, 65, 66.
 *
 * 65% document viewer / 35% metadata on desktop; on narrow screens the two
 * stack. The header carries the Edit Sheet (W1-WEB-031) and the Archive menu
 * (W1-WEB-032).
 *
 * An archived contract stays reachable by direct link — archiving hides it from
 * the list and the dashboard (the owner's decision for M7) rather than deleting
 * it — but Edit and Archive are disabled, because changing a record the user
 * cannot see, or archiving it twice, would both be confusing.
 */

export type ContractDetailData = {
  id: string;
  contract_number: string | null;
  signed_date: string | null;
  duration_text: string | null;
  expiry_date: string | null;
  partner_text: string | null;
  partner_id: string | null;
  /** Resolved through the partner link; null for a contract with free text only. */
  partner_name?: string | null;
  /** Round 33 — the company the contract is signed for; null pre-round-33. */
  company_id: string | null;
  /** Round 33+ — tên công ty (do server `getContract` resolve qua embed). */
  company_name?: string | null;
  notes: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export function ContractDetail({
  contract,
  partners = [],
  files,
  filesError,
  initialViewUrl,
  initialSelectedId,
  canDelete = false,
}: {
  contract: ContractDetailData;
  /** The partner directory, for the Edit Sheet's combobox. */
  partners?: Pick<PartnerRow, "id" | "name">[];
  files: SelectableFile[];
  filesError?: string | null;
  /** Signed on the server when the page opened (plan section 59). */
  initialViewUrl?: ViewUrl | null;
  /** `?file=<id>` deep link. */
  initialSelectedId?: string | null;
  /** Round 19 — show the unarchive/delete actions (delete-admin emails only). */
  canDelete?: boolean;
}) {
  const router = useRouter();
  const archived = Boolean(contract.archived_at);
  const todayStr = businessDate();
  const isExpired = Boolean(contract.expiry_date && contract.expiry_date < todayStr);

  const fields: [string, string][] = [
    ["Số hợp đồng", contract.contract_number ?? "—"],
    ["Ngày ký", formatDateOnly(contract.signed_date)],
    ["Thời hạn", formatDuration(contract.duration_text, contract.signed_date, contract.expiry_date)],
    ["Ngày hết hạn", formatDateOnly(contract.expiry_date)],
    // The linked partner's name wins; the free-text column is what an older
    // contract still shows (feature round 2).
    ["Đối tác", partnerDisplayName(contract)],
  ];

  // Round 16: the notes row only exists for old contracts that actually have one
  // — a new contract shows no empty row and no em-dash.
  if (contract.notes?.trim()) {
    fields.push(["Ghi chú", contract.notes]);
  }

  return (
    <div className="flex min-h-[calc(100svh-4rem)] flex-col gap-4 p-4 sm:p-6">
      <header className="flex flex-wrap items-center gap-2 rounded-[18px] border border-border bg-card px-4 py-3 shadow-hrp-card">
        <Button variant="ghost" size="sm" asChild className="rounded-full">
          <Link href="/contracts">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Hợp đồng
          </Link>
        </Button>

        <h1 className="min-w-0 flex-1 truncate text-lg font-bold tracking-[-0.01em] text-[var(--hrp-navy)]">
          {contract.contract_number ?? "Hợp đồng"}
        </h1>

        {archived && (
          <Badge
            variant="secondary"
            data-testid="contract-archived-badge"
            className="rounded-full"
          >
            Đã lưu trữ
          </Badge>
        )}

        {archived ? (
          <>
            <Button variant="outline" size="sm" disabled>
              Sửa
            </Button>
            <Button variant="ghost" size="icon" aria-label="Thao tác khác" disabled>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
            {canDelete && <UnarchiveContractButton contractId={contract.id} />}
          </>
        ) : (
          <>
            <RenewContractDialog
              contract={contract}
              trigger={
                <Button
                  variant={isExpired ? "default" : "outline"}
                  size="sm"
                  className={cn(
                    "rounded-full",
                    isExpired && "bg-primary hover:bg-[var(--hrp-primary-hover)] text-primary-foreground shadow-[0_6px_16px_-6px_hsl(var(--primary))]",
                  )}
                  data-testid="contract-renew-button"
                >
                  <CalendarPlus className="mr-1 h-4 w-4" />
                  Gia hạn
                </Button>
              }
            />
            <EditContractSheet contract={contract} partners={partners} />
            <ContractActionsMenu
              contractId={contract.id}
              contractNumber={contract.contract_number}
            />
          </>
        )}

        {canDelete && (
          <DeleteContractButton
            contractId={contract.id}
            label="Xoá hợp đồng"
            onDeleted={() => router.push("/contracts")}
          />
        )}
      </header>

      {!archived && isExpired && (
        <div className="rounded-[16px] border border-rose-500/30 bg-rose-500/[0.06] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                Hợp đồng này <strong>đã hết hạn</strong> từ ngày {formatDateOnly(contract.expiry_date)} ({formatExpiryHint(contract.expiry_date)}).
              </span>
            </div>
            <RenewContractDialog
              contract={contract}
              trigger={
                <Button
                  size="sm"
                  className="rounded-full bg-primary hover:bg-[var(--hrp-primary-hover)] text-primary-foreground font-semibold shadow-[0_6px_16px_-6px_hsl(var(--primary))] transition-all"
                >
                  <CalendarPlus className="mr-1.5 h-4 w-4" />
                  Gia hạn ngay
                </Button>
              }
            />
          </div>
        </div>
      )}

      {archived && (
        <div>
          <Alert data-testid="contract-archived-notice" className="rounded-[16px] border-border bg-card shadow-hrp-card">
            <AlertTitle>Hợp đồng đã được lưu trữ</AlertTitle>
            <AlertDescription>
              Hợp đồng này đã bị ẩn khỏi danh sách và trang tổng quan. Dữ liệu và
              tệp đính kèm vẫn được giữ nguyên.
            </AlertDescription>
          </Alert>
        </div>
      )}

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
        {/* 65% — document viewer (plan section 54) */}
        <section aria-label="Tài liệu" className="min-h-[28rem] min-w-0 space-y-3 rounded-[18px] border border-border bg-card p-3 shadow-hrp-card">
          {filesError && (
            <Alert variant="destructive">
              <AlertTitle>Không đọc được danh sách tài liệu</AlertTitle>
              <AlertDescription>{filesError}</AlertDescription>
            </Alert>
          )}
          <DocumentViewer
            contractId={contract.id}
            files={files}
            initialViewUrl={initialViewUrl}
            initialSelectedId={initialSelectedId}
            canDelete={canDelete && !archived}
            readOnly={archived}
          />
        </section>

        {/* 35% — metadata (plan section 54) */}
        <aside aria-label="Thông tin hợp đồng" className="min-w-0 h-fit space-y-3 rounded-[18px] border border-border bg-card p-5 shadow-hrp-card">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--hrp-navy)]">
            Thông tin hợp đồng
          </h2>

          <dl className="space-y-3">
            {fields.map(([label, value], index) => (
              <div key={label}>
                {index > 0 && <Separator className="mb-3" />}
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="whitespace-pre-line text-sm font-medium break-words">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <Separator />
          <p className="text-xs text-muted-foreground">
            Cập nhật lần cuối: {formatDateTime(contract.updated_at)}
          </p>
        </aside>
      </div>
    </div>
  );
}
