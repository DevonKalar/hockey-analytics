export type SortValue = string | number | null | undefined;

export type SortDirection = "asc" | "desc";

export interface StatSort {
  columnId: string;
  direction: SortDirection;
}

// Numeric collation reads "9:05" as less than "16:48". It compares runs of
// digits, so it can't order decimals or negative numbers.
const collator = new Intl.Collator("en", { numeric: true });

/** True for a value that a table shows as a dash and sorts last. */
export const isMissing = (value: SortValue) =>
  value === null || value === undefined || value === "" || Number.isNaN(value);

function compare(a: string | number, b: string | number): number {
  const numberA = Number(a);
  const numberB = Number(b);
  const aIsNumber = !Number.isNaN(numberA);
  const bIsNumber = !Number.isNaN(numberB);
  if (aIsNumber && bIsNumber) return numberA - numberB;
  // Keeping numbers ahead of other text gives a mixed column one stable order.
  if (aIsNumber !== bIsNumber) return aIsNumber ? -1 : 1;
  return collator.compare(String(a), String(b));
}

/** A sorted copy of `rows`. Missing values go last in both directions. */
export function sortRows<Row>(
  rows: readonly Row[],
  value: (row: Row) => SortValue,
  direction: SortDirection,
): Row[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...rows].sort((rowA, rowB) => {
    const a = value(rowA);
    const b = value(rowB);
    if (isMissing(a) || isMissing(b)) {
      return Number(isMissing(a)) - Number(isMissing(b));
    }
    return sign * compare(a!, b!);
  });
}

/** The sort after a click on a column header. Stats read best-first. */
export function nextSort(current: StatSort | null, columnId: string): StatSort {
  const flip = current?.columnId === columnId && current.direction === "desc";
  return { columnId, direction: flip ? "asc" : "desc" };
}
