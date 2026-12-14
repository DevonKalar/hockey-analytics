import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { type StatColumn, StatTable, type StatTableProps } from "./StatTable";

interface Skater {
  id: number;
  name: string;
  p60: number | null;
}

const columns: StatColumn<Skater>[] = [
  { id: "name", header: "Player", value: (row) => row.name },
  {
    id: "p60",
    header: "P/60",
    value: (row) => row.p60,
    cell: (row) => row.p60?.toFixed(2) ?? "—",
    numeric: true,
  },
];

const rows: Skater[] = [
  { id: 1, name: "Brandvold", p60: 2.05 },
  { id: 2, name: "Okafor", p60: 3.12 },
  { id: 3, name: "Lindqvist", p60: null },
];

function renderTable(props: Partial<StatTableProps<Skater>> = {}) {
  return render(
    <StatTable
      caption="Skaters — 5v5"
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      {...props}
    />,
  );
}

const names = () =>
  screen.getAllByRole("rowheader").map((cell) => cell.textContent);
const header = (name: string) => screen.getByRole("columnheader", { name });
const sortBy = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

describe("StatTable", () => {
  it("names the table and its scroll area after the caption", () => {
    renderTable();

    expect(screen.getByRole("table", { name: "Skaters — 5v5" })).toBeVisible();
    expect(
      screen.getByRole("region", { name: "Skaters — 5v5" }),
    ).toHaveAttribute("tabindex", "0");
  });

  it("credits MoneyPuck", () => {
    renderTable();

    expect(screen.getByRole("link", { name: "MoneyPuck.com" })).toHaveAttribute(
      "href",
      "https://moneypuck.com",
    );
  });

  it("keeps the given order until a header is used", () => {
    renderTable();

    expect(names()).toEqual(["Brandvold", "Okafor", "Lindqvist"]);
    expect(header("P/60")).not.toHaveAttribute("aria-sort");
  });

  it("sorts descending, then ascending, and marks the column", async () => {
    renderTable();

    await sortBy("P/60");
    expect(names()).toEqual(["Okafor", "Brandvold", "Lindqvist"]);
    expect(header("P/60")).toHaveAttribute("aria-sort", "descending");

    await sortBy("P/60");
    expect(names()).toEqual(["Brandvold", "Okafor", "Lindqvist"]);
    expect(header("P/60")).toHaveAttribute("aria-sort", "ascending");
    expect(header("Player")).not.toHaveAttribute("aria-sort");
  });

  it("starts from the default sort", () => {
    renderTable({ defaultSort: { columnId: "name", direction: "asc" } });

    expect(names()).toEqual(["Brandvold", "Lindqvist", "Okafor"]);
  });

  it("shows only the sort it is given when controlled", async () => {
    const onSortChange = vi.fn();
    renderTable({ sort: null, onSortChange });

    await sortBy("P/60");

    expect(onSortChange).toHaveBeenCalledExactlyOnceWith({
      columnId: "p60",
      direction: "desc",
    });
    expect(names()).toEqual(["Brandvold", "Okafor", "Lindqvist"]);
  });

  it("offers no button for a column that cannot be sorted", () => {
    renderTable({ columns: [{ ...columns[0]!, sortable: false }] });

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("marks the highlighted row in words as well as colour", () => {
    renderTable({ highlightedRowKey: 2 });

    expect(names()).toEqual(["Brandvold", "Okafor (highlighted)", "Lindqvist"]);
  });

  it("shows a dash for a missing value", () => {
    renderTable({
      columns: [columns[0]!, { ...columns[1]!, cell: undefined }],
    });

    const row = screen.getByRole("row", { name: /Lindqvist/ });
    expect(within(row).getByRole("cell")).toHaveTextContent("—");
  });

  it("says so when there are no rows", () => {
    renderTable({ rows: [], emptyMessage: "No skaters match these filters." });

    expect(
      screen.getByRole("cell", { name: "No skaters match these filters." }),
    ).toHaveAttribute("colspan", "2");
  });

  it.each([Number.NaN, ""])("shows a dash for the value %o", (value) => {
    renderTable({
      columns: [columns[0]!, { id: "gpg", header: "G/GP", value: () => value }],
      rows: rows.slice(0, 1),
    });

    expect(screen.getByRole("cell")).toHaveTextContent("—");
  });
});
