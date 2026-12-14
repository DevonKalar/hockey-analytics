import { type ReactNode, useId, useState } from "react";

import { cx } from "../../lib/cx";
import { DataCredit } from "../DataCredit/DataCredit";
import {
  isMissing,
  nextSort,
  sortRows,
  type SortValue,
  type StatSort,
} from "./sort";

export interface StatColumn<Row> {
  id: string;
  /** The stat abbreviation, such as "xGF%". */
  header: string;
  /** What the column sorts by, and what it shows without a `cell`. */
  value: (row: Row) => SortValue;
  /** Replaces the plain value, for formatting, links or small bars. */
  cell?: ((row: Row) => ReactNode) | undefined;
  /** Right-aligned in the data font. */
  numeric?: boolean | undefined;
  /** Defaults to true. */
  sortable?: boolean | undefined;
}

export interface StatTableProps<Row> {
  /** What, situation and sample: "Opponent skaters — 5v5, last 10 GP". */
  caption: string;
  /** The first column names each row. */
  columns: readonly StatColumn<Row>[];
  rows: readonly Row[];
  getRowKey: (row: Row) => string | number;
  /** Set this to control sorting. `null` means unsorted. */
  sort?: StatSort | null | undefined;
  defaultSort?: StatSort | undefined;
  onSortChange?: ((sort: StatSort) => void) | undefined;
  /** The one row the report is about. */
  highlightedRowKey?: string | number | undefined;
  emptyMessage?: string | undefined;
  className?: string | undefined;
}

const ARROWS = { asc: "▲", desc: "▼" } as const;
const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

const headerText =
  "font-display text-eyebrow font-semibold tracking-[0.1em] uppercase";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

function plainValue(value: SortValue) {
  return isMissing(value) ? "—" : value;
}

/** A dense, sortable table of players, lines or games. */
export function StatTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  sort,
  defaultSort,
  onSortChange,
  highlightedRowKey,
  emptyMessage = "No data yet.",
  className,
}: StatTableProps<Row>) {
  const captionId = useId();
  const [ownSort, setOwnSort] = useState<StatSort | null>(defaultSort ?? null);
  const activeSort = sort === undefined ? ownSort : sort;
  const sortColumn = columns.find(
    (column) => column.id === activeSort?.columnId,
  );
  const sortedRows =
    activeSort && sortColumn
      ? sortRows(rows, sortColumn.value, activeSort.direction)
      : rows;

  function toggle(columnId: string) {
    const next = nextSort(activeSort, columnId);
    setOwnSort(next);
    onSortChange?.(next);
  }

  return (
    <div
      className={cx("rounded-md border border-line bg-surface-100", className)}
    >
      {/* Focusable so that keyboard users can scroll a wide table. */}
      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        className={cx("overflow-x-auto rounded-t-md", focusRing)}
      >
        <table className="w-full border-collapse text-data">
          <caption
            id={captionId}
            className="px-3 pt-3 pb-2 text-left font-display text-title font-semibold"
          >
            {caption}
          </caption>
          <thead>
            <tr>
              {columns.map((column) => {
                const direction =
                  column.id === activeSort?.columnId
                    ? activeSort.direction
                    : undefined;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={direction && ARIA_SORT[direction]}
                    className={cx(
                      "h-8 border-b border-line-strong bg-surface-200 p-0 whitespace-nowrap",
                      headerText,
                      column.numeric ? "text-right" : "text-left",
                      direction ? "text-ink" : "text-ink-muted",
                    )}
                  >
                    {column.sortable === false ? (
                      <span className="px-3">{column.header}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggle(column.id)}
                        className={cx(
                          "flex h-8 w-full cursor-pointer items-center gap-1 px-3 uppercase hover:text-ink",
                          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
                          column.numeric && "justify-end",
                        )}
                      >
                        {column.header}
                        {/* Before the label in number columns, so that the
                            label lines up with the figures under it. */}
                        <span
                          aria-hidden="true"
                          className={cx(
                            "inline-block w-2.5 text-[9px] text-red-text",
                            column.numeric && "-order-1",
                          )}
                        >
                          {direction && ARROWS[direction]}
                        </span>
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => {
              const key = getRowKey(row);
              const highlighted = key === highlightedRowKey;
              return (
                <tr
                  key={key}
                  className={cx(
                    "border-b border-line last:border-b-0",
                    highlighted ? "bg-gold-soft" : "hover:bg-surface-200",
                  )}
                >
                  {columns.map((column, index) => {
                    const Cell = index === 0 ? "th" : "td";
                    return (
                      <Cell
                        key={column.id}
                        scope={index === 0 ? "row" : undefined}
                        className={cx(
                          "h-8 px-3 whitespace-nowrap",
                          column.numeric
                            ? "text-right font-mono tabular-nums"
                            : "text-left",
                          index === 0
                            ? "relative font-semibold"
                            : "font-normal",
                          index === 0 &&
                            highlighted &&
                            "shadow-[inset_3px_0_0_var(--color-gold-text)]",
                        )}
                      >
                        {column.cell
                          ? column.cell(row)
                          : plainValue(column.value(row))}
                        {index === 0 && highlighted && (
                          <span className="sr-only"> (highlighted)</span>
                        )}
                      </Cell>
                    );
                  })}
                </tr>
              );
            })}
            {sortedRows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="h-16 px-3 text-center text-ink-muted"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <DataCredit className="border-t border-line px-3 py-2" />
    </div>
  );
}
