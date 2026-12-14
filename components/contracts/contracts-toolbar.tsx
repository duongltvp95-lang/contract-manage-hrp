"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { DateField } from "@/components/contracts/date-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  contractsHref,
  hasActiveFilters,
  PRESET_LABELS,
  PRESET_OPTIONS,
  type ContractsQuery,
  type ExpiryPreset,
} from "@/lib/contracts-query";
import { cn } from "@/lib/utils";

/**
 * Search + filter controls — plan sections 50, 51, 52.
 *
 * Every control writes straight into the URL, which is the single source of
 * truth for the list. There is no local query state to keep in sync, so a
 * filtered view is always shareable and back/forward works.
 */

const ALL = "all";

export function ContractsToolbar({
  query,
  scope = "active",
}: {
  query: ContractsQuery;
  scope?: "active" | "expired" | "expiring" | "no-files" | "archived" | "undated";
}) {
  const router = useRouter();
  const go = (patch: Partial<ContractsQuery>) => {
    let href = contractsHref(patch, query);
    if (scope !== "active") {
      href = `${href}${href.includes("?") ? "&" : "?"}scope=${scope}`;
    }
    router.push(href);
  };

  return (
    <div className="rounded-[18px] border border-border bg-card p-4 shadow-hrp-card space-y-4">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("q");
          go({ q: typeof value === "string" ? value : "", page: 1 });
        }}
      >
        <Input
          name="q"
          defaultValue={query.q}
          placeholder="Tìm theo số hợp đồng hoặc đối tác..."
          aria-label="Tìm hợp đồng"
          className="h-10 max-w-sm rounded-lg border-border bg-card"
        />
        <Button
          type="submit"
          className="h-9 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-[0_8px_18px_-10px_hsl(var(--primary))] hover:bg-[var(--hrp-primary-hover)]"
        >
          <Search className="mr-1.5 h-3.5 w-3.5" />
          Tìm
        </Button>
        {hasActiveFilters(query) && (
          <Button
            type="button"
            variant="outline"
            asChild
            className="h-9 rounded-full border-border bg-card px-3.5 text-xs font-medium text-[var(--hrp-navy)] hover:border-primary hover:bg-[var(--hrp-surface-muted)]"
          >
            <Link href={scope !== "active" ? `/contracts?scope=${scope}` : "/contracts"}>
              <X className="mr-1.5 h-3.5 w-3.5" />
              Xoá bộ lọc
            </Link>
          </Button>
        )}
      </form>

      <div
        className={cn(
          "grid gap-3 sm:grid-cols-2",
          scope === "active" ? "lg:grid-cols-5" : "lg:grid-cols-4",
        )}
      >
        {/* Round 20: the expiry preset is redundant on the expired/expiring/archived tabs
            (the scope already answers the question), so it is hidden there. */}
        {scope === "active" && (
          <div className="space-y-1.5">
            <Label htmlFor="preset">Trạng thái hạn</Label>
            <Select
              value={query.preset || ALL}
              onValueChange={(value) =>
                go({
                  preset: value === ALL ? "" : (value as ExpiryPreset),
                  page: 1,
                })
              }
            >
              <SelectTrigger id="preset">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Tất cả</SelectItem>
                {/* Round 20: "Đã hết hạn" is now the expired TAB, so the preset
                    only keeps the "expiring soon" windows that still make sense
                    within the active scope. */}
                {PRESET_OPTIONS.filter((preset) => preset !== "expired").map(
                  (preset) => (
                    <SelectItem key={preset} value={preset}>
                      {PRESET_LABELS[preset]}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
        )}

        <DateFilter
          id="signedFrom"
          label="Ngày ký từ"
          value={query.signedFrom}
          onChange={(value) => go({ signedFrom: value ?? "", page: 1 })}
        />
        <DateFilter
          id="signedTo"
          label="Ngày ký đến"
          value={query.signedTo}
          onChange={(value) => go({ signedTo: value ?? "", page: 1 })}
        />
        <DateFilter
          id="expiryFrom"
          label="Hết hạn từ"
          value={query.expiryFrom}
          onChange={(value) => go({ expiryFrom: value ?? "", page: 1 })}
        />
        <DateFilter
          id="expiryTo"
          label="Hết hạn đến"
          value={query.expiryTo}
          onChange={(value) => go({ expiryTo: value ?? "", page: 1 })}
        />
      </div>
    </div>
  );
}

function DateFilter({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <DateField
        id={id}
        value={value || undefined}
        onChange={onChange}
        placeholder="Tất cả"
      />
    </div>
  );
}
