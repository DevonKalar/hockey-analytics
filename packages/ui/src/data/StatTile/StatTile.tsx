import type { ReactNode } from "react";

import { cx } from "../../lib/cx";

export interface StatTileProps {
  /** Metric and situation, such as "xGF% · 5v5". */
  label: ReactNode;
  /** The number only. */
  value: ReactNode;
  /** "%" or "/60". */
  unit?: string | undefined;
  /** League rank as an ordinal, such as "4th". */
  rank?: string | undefined;
  /** Signed difference from the league average. */
  delta?: number | undefined;
  /** What the delta compares with, such as "vs lg". */
  deltaLabel?: string | undefined;
  /**
   * Formats the delta. A plus sign is added to positive values. Defaults to at
   * most two decimals.
   */
  formatDelta?: ((delta: number) => string) | undefined;
  className?: string | undefined;
}

// Direction, not judgement: the colour says above or below, never good or bad.
const DIRECTIONS = {
  up: { arrow: "▲", color: "text-red-text" },
  down: { arrow: "▼", color: "text-steel" },
  level: { arrow: "■", color: "text-ink-muted" },
} as const;

const defaultFormat = new Intl.NumberFormat("en", {
  maximumFractionDigits: 2,
  useGrouping: false,
});

function Delta({
  delta,
  label,
  format = (value) => defaultFormat.format(value),
}: {
  delta: number;
  label: string | undefined;
  format: ((delta: number) => string) | undefined;
}) {
  // The direction follows the printed figure, so that a difference too small
  // to show doesn't get an arrow beside a zero.
  const shownAsZero = !/[1-9]/.test(format(delta));
  const direction = shownAsZero ? "level" : delta > 0 ? "up" : "down";
  const { arrow, color } = DIRECTIONS[direction];
  return (
    <span data-direction={direction} className={color}>
      <span aria-hidden="true">{arrow} </span>
      {direction === "up" && "+"}
      {format(shownAsZero ? 0 : delta)}
      {label && <span className="text-ink-muted"> {label}</span>}
    </span>
  );
}

/** One headline number with its league rank and difference from average. */
export function StatTile({
  label,
  value,
  unit,
  rank,
  delta,
  deltaLabel,
  formatDelta,
  className,
}: StatTileProps) {
  return (
    <div
      className={cx(
        "flex min-w-42 flex-col gap-1 rounded-md border border-line bg-surface-100 p-4",
        className,
      )}
    >
      <div className="font-display text-eyebrow font-semibold tracking-[0.12em] text-ink-muted uppercase">
        {label}
      </div>
      <div className="font-display text-stat font-bold tabular-nums">
        {value}
        {unit && (
          <span className="ml-1 font-sans text-body font-medium text-ink-muted">
            {unit}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 font-mono text-eyebrow text-ink-muted">
        {rank && <span className="text-ink">{rank}</span>}
        {delta !== undefined && Number.isFinite(delta) && (
          <Delta delta={delta} label={deltaLabel} format={formatDelta} />
        )}
      </div>
    </div>
  );
}
