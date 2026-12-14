import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import storybook from "eslint-plugin-storybook";

import { forecheckEslint } from "./eslint.js";

/**
 * The shared config plus the React and Storybook rules.
 *
 * @param {string} tsconfigRootDir
 */
export function forecheckReactEslint(tsconfigRootDir) {
  return defineConfig(
    globalIgnores(["storybook-static/"]),
    forecheckEslint(tsconfigRootDir),
    reactHooks.configs.flat.recommended,
    storybook.configs["flat/recommended"],
  );
}
