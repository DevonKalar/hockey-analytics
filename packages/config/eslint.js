import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

/**
 * Shared flat config. Each package passes its own directory so type-aware
 * rules resolve that package's tsconfig.
 *
 * @param {string} tsconfigRootDir
 */
export function forecheckEslint(tsconfigRootDir) {
  return defineConfig(
    globalIgnores(["dist/"]),
    js.configs.recommended,
    tseslint.configs.recommendedTypeChecked,
    {
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir },
      },
    },
    {
      // Config files sit outside the TypeScript project.
      files: ["**/*.{js,cjs,mjs}"],
      extends: [tseslint.configs.disableTypeChecked],
    },
    {
      files: ["**/*.cjs"],
      languageOptions: {
        sourceType: "commonjs",
        globals: { module: "writable", require: "readonly" },
      },
    },
  );
}
