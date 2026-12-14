"use client";

import { FileSpreadsheet } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Partner export menu — round 23.
 *
 * Three plain `<a>` links to the export route (NOT Next `Link`: the router
 * would intercept the click, issue a 405 POST, and only then fall back to the
 * download). A real anchor downloads the workbook in one step.
 */
export function PartnersExportMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          data-testid="partners-export-button"
          className="h-9 rounded-full border-border bg-card px-4 text-xs font-medium text-[var(--hrp-navy)] shadow-2xs hover:border-primary hover:bg-[var(--hrp-surface-muted)]"
        >
          <FileSpreadsheet className="mr-1.5 h-4 w-4" />
          Xuất Excel
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="rounded-[18px] border border-border/80 bg-card p-1.5 shadow-hrp-card-hover"
      >
        <DropdownMenuItem asChild data-testid="partners-export-item-all">
          <a href="/api/partners/export" title="Xuất toàn bộ danh bạ đối tác ra file Excel">
            Xuất tất cả
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild data-testid="partners-export-item-active">
          <a
            href="/api/partners/export?status=active"
            title="Chỉ xuất danh sách đối tác đang hợp tác"
          >
            Xuất đang hợp tác
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild data-testid="partners-export-item-stopped">
          <a
            href="/api/partners/export?status=stopped"
            title="Chỉ xuất danh sách đối tác đã dừng hợp tác"
          >
            Xuất đã dừng hợp tác
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
