import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

import { Segmented } from "./Segmented";

const gameStates = [
  { value: "5v5", label: "5v5" },
  { value: "pp", label: "PP" },
  { value: "pk", label: "PK" },
  { value: "all", label: "All" },
];

const meta = {
  title: "Primitives/Segmented",
  component: Segmented,
  args: { label: "Game state", options: gameStates },
} satisfies Meta<typeof Segmented>;

export default meta;
type Story = StoryObj<typeof meta>;

export const GameState: Story = {};

export const SampleWindow: Story = {
  args: {
    label: "Sample window",
    options: [
      { value: "l10", label: "Last 10" },
      { value: "season", label: "Season" },
    ],
    defaultValue: "season",
  },
};

/** The page owns the value, for example to keep it in the URL. */
export const Controlled: Story = {
  render: function Render(args) {
    const [value, setValue] = useState("pp");
    return (
      <div className="flex flex-col items-start gap-3">
        <Segmented {...args} value={value} onChange={setValue} />
        <p>Selected: {value}</p>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: "PK" }));
    await expect(canvas.getByText("Selected: pk")).toBeVisible();
  },
};

/** Five options wrap instead of pushing a narrow screen sideways. */
export const NarrowContainer: Story = {
  args: {
    label: "Leader category",
    options: [
      { value: "pts", label: "Points" },
      { value: "g", label: "Goals" },
      { value: "a", label: "Assists" },
      { value: "p60", label: "P/60" },
      { value: "xgf", label: "xGF%" },
    ],
  },
  render: (args) => (
    <div className="w-60">
      <Segmented {...args} />
    </div>
  ),
};
