import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

import type { StatSort } from "./sort";
import { type StatColumn, StatTable } from "./StatTable";

interface Skater {
  number: number;
  name: string;
  position: string;
  toi: string;
  p60: number | null;
  xgf: number;
  cf: number;
}

// Made-up players.
const skaters: Skater[] = [
  {
    number: 19,
    name: "M. Halvorsen",
    position: "LW",
    toi: "15:10",
    p60: 2.41,
    xgf: 56.3,
    cf: 53.8,
  },
  {
    number: 91,
    name: "J. Okafor",
    position: "C",
    toi: "16:48",
    p60: 3.12,
    xgf: 58.7,
    cf: 55,
  },
  {
    number: 27,
    name: "T. Brandvold",
    position: "RW",
    toi: "14:55",
    p60: 2.05,
    xgf: 55.9,
    cf: 52.1,
  },
  {
    number: 4,
    name: "R. Lindqvist",
    position: "D",
    toi: "19:30",
    p60: 0.84,
    xgf: 44.2,
    cf: 47.5,
  },
  {
    number: 55,
    name: "C. Mercier",
    position: "D",
    toi: "9:12",
    p60: null,
    xgf: 48,
    cf: 49.6,
  },
];

const columns: StatColumn<Skater>[] = [
  {
    id: "player",
    header: "Player",
    value: (row) => row.name,
    cell: (row) => `#${row.number} ${row.name}`,
  },
  { id: "position", header: "Pos", value: (row) => row.position },
  { id: "toi", header: "TOI/GP", value: (row) => row.toi, numeric: true },
  {
    id: "p60",
    header: "P/60",
    value: (row) => row.p60,
    cell: (row) => row.p60?.toFixed(2) ?? "—",
    numeric: true,
  },
  {
    id: "xgf",
    header: "xGF%",
    value: (row) => row.xgf,
    cell: (row) => row.xgf.toFixed(1),
    numeric: true,
  },
  {
    id: "cf",
    header: "CF%",
    value: (row) => row.cf,
    cell: (row) => row.cf.toFixed(1),
    numeric: true,
  },
];

const meta = {
  title: "Data/StatTable",
  component: StatTable<Skater>,
  args: {
    caption: "Opponent skaters — 5v5, last 10 GP",
    columns,
    rows: skaters,
    getRowKey: (row) => row.number,
    defaultSort: { columnId: "xgf", direction: "desc" },
  },
} satisfies Meta<typeof StatTable<Skater>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Highlighted: Story = { args: { highlightedRowKey: 91 } };

export const Empty: Story = {
  args: { rows: [], emptyMessage: "No skaters match these filters." },
};

/** The page owns the sort, for example to keep it in the URL. */
export const Controlled: Story = {
  render: function Render(args) {
    const [sort, setSort] = useState<StatSort | null>(null);
    return <StatTable {...args} sort={sort} onSortChange={setSort} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "TOI/GP" }));
    await expect(canvas.getAllByRole("rowheader")[0]).toHaveTextContent(
      "R. Lindqvist",
    );
  },
};

/** A wide table scrolls inside its card. The page does not. */
export const NarrowContainer: Story = {
  args: { highlightedRowKey: 91 },
  decorators: [
    (Story) => (
      <div className="max-w-80">
        <Story />
      </div>
    ),
  ],
};

export const ButtonsInCells: Story = {
  args: {
    columns: [
      {
        ...columns[0]!,
        cell: (row) => (
          <button
            type="button"
            className="cursor-pointer rounded-xs font-semibold underline decoration-line-strong underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {row.name}
          </button>
        ),
      },
      ...columns.slice(1),
    ],
  },
};
