import type { Meta, StoryObj } from "@storybook/react-vite";

import { StatTile } from "./StatTile";

const meta = {
  title: "Data/StatTile",
  component: StatTile,
  args: {
    label: "xGF% · 5v5",
    value: "54.2",
    unit: "%",
    rank: "4th",
    delta: 3.1,
    deltaLabel: "vs lg",
    className: "max-w-xs",
  },
} satisfies Meta<typeof StatTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AboveLeague: Story = {};

export const BelowLeague: Story = {
  args: {
    label: "PP conversion",
    value: "18.9",
    rank: "21st",
    delta: -2.4,
  },
};

export const LevelWithLeague: Story = {
  args: { label: "Save %", value: ".905", unit: undefined, delta: 0 },
};

export const ValueOnly: Story = {
  args: {
    label: "Games played",
    value: "31",
    unit: undefined,
    rank: undefined,
    delta: undefined,
    deltaLabel: undefined,
  },
};

export const LongLabel: Story = {
  args: {
    label: "High-danger chances against per 60 · 5v5, last 10 GP",
    value: "11.62",
    unit: "/60",
    deltaLabel: "vs league average",
    formatDelta: (delta) => delta.toFixed(2),
  },
};

/** How tiles sit at the top of a dashboard. */
export const Row: Story = {
  decorators: [
    () => (
      <div className="grid grid-cols-[repeat(auto-fit,minmax(10.5rem,1fr))] gap-4">
        <StatTile
          label="xGF% · 5v5"
          value="54.2"
          unit="%"
          rank="4th"
          delta={3.1}
          deltaLabel="vs lg"
        />
        <StatTile
          label="PP conversion"
          value="18.9"
          unit="%"
          rank="21st"
          delta={-2.4}
          deltaLabel="vs lg"
        />
        <StatTile
          label="Shots against / 60"
          value="27.8"
          rank="6th"
          delta={-1.9}
          deltaLabel="vs lg"
        />
      </div>
    ),
  ],
};
