import type { Meta, StoryObj } from "@storybook/react-vite";

import { DataCredit } from "./DataCredit";

const meta = {
  title: "Data/DataCredit",
  component: DataCredit,
} satisfies Meta<typeof DataCredit>;

export default meta;
type Story = StoryObj<typeof meta>;

/** For charts. StatTable already includes it. */
export const Default: Story = {};
