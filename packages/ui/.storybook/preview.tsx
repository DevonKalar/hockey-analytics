import type { Preview } from "@storybook/react-vite";

import "./preview.css";

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Forecheck theme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "arena", title: "Arena (dark)" },
          { value: "ice", title: "Ice (light)" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "arena" },
  decorators: [
    (Story, { globals }) => {
      document.documentElement.dataset["theme"] = String(globals["theme"]);
      return <Story />;
    },
  ],
  parameters: {
    a11y: { test: "error" },
    controls: { expanded: true },
  },
};

export default preview;
