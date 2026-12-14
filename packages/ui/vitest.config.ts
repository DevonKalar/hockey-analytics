import path from "node:path";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

/** Runs every story, with its axe checks, in a real browser in one theme. */
function stories(theme: "arena" | "ice") {
  return {
    extends: true as const,
    plugins: [
      storybookTest({
        configDir: path.join(import.meta.dirname, ".storybook"),
        storybookScript: "pnpm storybook --no-open",
        initialGlobals: { theme },
      }),
    ],
    test: {
      name: `stories-${theme}`,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright({}),
        instances: [{ browser: "chromium" as const }],
      },
    },
  };
}

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["src/**/*.test.{ts,tsx}"],
          setupFiles: ["./vitest.setup.ts"],
        },
      },
      stories("arena"),
      stories("ice"),
    ],
  },
});
