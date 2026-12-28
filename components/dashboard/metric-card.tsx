import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Dashboard metric card — plan sections 67, 68, 79; round 17 refresh.
 *
 * A pastel card with a large coloured icon beside the number. The tone selects
 * the pastel background and the icon colour; the number itself stays a neutral
 * `text-gray-800`.
 */

type Tone = "default" | "warning" | "danger";

const TONE_STYLES: Record<
  Tone,
  { card: string; iconWrap: string; badge: string }
> = {
  default: {
    card: "border border-border bg-card shadow-hrp-card hover:shadow-hrp-card-hover hover:-translate-y-0.5 transition-all duration-200 rounded-[18px]",
    iconWrap: "bg-[var(--hrp-primary-soft)] text-primary border border-[var(--hrp-primary-soft-border)]",
    badge: "text-primary bg-[var(--hrp-primary-soft)] border border-[var(--hrp-primary-soft-border)]",
  },
  warning: {
    card: "border border-amber-500/35 bg-gradient-to-br from-amber-500/[0.05] via-card to-card shadow-hrp-card hover:shadow-hrp-card-hover hover:-translate-y-0.5 transition-all duration-200 rounded-[18px]",
    iconWrap: "bg-amber-500/[0.12] text-amber-700 dark:text-amber-400 border border-amber-500/25",
    badge: "text-amber-800 bg-amber-500/[0.12] dark:text-amber-300 border border-amber-500/30",
  },
  danger: {
    card: "border border-rose-500/35 bg-gradient-to-br from-rose-500/[0.05] via-card to-card shadow-hrp-card hover:shadow-hrp-card-hover hover:-translate-y-0.5 transition-all duration-200 rounded-[18px]",
    iconWrap: "bg-rose-500/[0.12] text-rose-700 dark:text-rose-400 border border-rose-500/25",
    badge: "text-rose-800 bg-rose-500/[0.12] dark:text-rose-300 border border-rose-500/30",
  },
};

export function MetricCard({
  title,
  value,
  hint,
  icon,
  tone = "default",
  testId,
  badgeText,
}: {
  title: string;
  value: number | string;
  hint?: string;
  icon?: ReactNode;
  tone?: Tone;
  testId?: string;
  badgeText?: string;
}) {
  const styles = TONE_STYLES[tone];

  return (
    <Card data-testid={testId} className={cn("relative overflow-hidden group", styles.card)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full hrp-hatched-circle opacity-75"
      />
      <CardContent className="relative p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className={cn(
                "flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[11px] transition-transform duration-200 group-hover:scale-105",
                styles.iconWrap,
              )}
            >
              {icon}
            </span>
            <p className="text-xs font-semibold text-muted-foreground truncate">
              {title}
            </p>
          </div>
          {badgeText && (
            <span className={cn("text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0", styles.badge)}>
              {badgeText}
            </span>
          )}
        </div>

        <div>
          <div className="text-3xl font-bold tabular-nums tracking-tight text-[var(--hrp-navy)]">
            {value}
          </div>
          {hint ? (
            <p className="mt-1 text-xs text-muted-foreground truncate">{hint}</p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
