import { describe, expect, it } from "vitest";

import { nextSort, sortRows, type SortValue } from "./sort";

const sorted = (values: SortValue[], direction: "asc" | "desc") =>
  sortRows(values, (value) => value, direction);

describe("sortRows", () => {
  it("orders numbers by size", () => {
    expect(sorted([10, -2, 9], "asc")).toEqual([-2, 9, 10]);
    expect(sorted([10, -2, 9], "desc")).toEqual([10, 9, -2]);
  });

  it("orders time on ice by minutes, not by first character", () => {
    expect(sorted(["16:48", "9:05", "15:10"], "desc")).toEqual([
      "16:48",
      "15:10",
      "9:05",
    ]);
  });

  it("orders numbers written as text by their value", () => {
    expect(sorted(["54.3", "54.25"], "asc")).toEqual(["54.25", "54.3"]);
    expect(sorted(["-2", "+0.42", "-10"], "asc")).toEqual([
      "-10",
      "-2",
      "+0.42",
    ]);
  });

  it("orders numbers before other text, whatever order they arrive in", () => {
    const expected = ["-10", "-2", "DNP"];

    expect(sorted(["DNP", "-2", "-10"], "asc")).toEqual(expected);
    expect(sorted(["-2", "DNP", "-10"], "asc")).toEqual(expected);
  });

  it.each(["asc", "desc"] as const)(
    "puts missing values last when %s",
    (direction) => {
      const result = sorted([null, 2, undefined, "", Number.NaN, 1], direction);

      expect(result.slice(0, 2)).toEqual(direction === "asc" ? [1, 2] : [2, 1]);
    },
  );

  it("keeps the given order for ties and leaves the input alone", () => {
    const rows = [
      { name: "b", gp: 1 },
      { name: "a", gp: 1 },
    ];

    expect(sortRows(rows, (row) => row.gp, "desc")).toEqual(rows);
    expect(sortRows(rows, (row) => row.name, "asc")).not.toBe(rows);
    expect(rows[0]!.name).toBe("b");
  });
});

describe("nextSort", () => {
  it("starts a new column descending, then flips", () => {
    const first = nextSort(null, "xgf");
    const second = nextSort(first, "xgf");

    expect(first).toEqual({ columnId: "xgf", direction: "desc" });
    expect(second).toEqual({ columnId: "xgf", direction: "asc" });
    expect(nextSort(second, "cf")).toEqual({
      columnId: "cf",
      direction: "desc",
    });
  });
});
