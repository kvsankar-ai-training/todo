// ESLint (flat config) for the plain-TypeScript frontend.
// Lints the source and enforces a cyclomatic-complexity ceiling.

import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  // Build output and generated code are not ours to lint.
  { ignores: ["dist/**", "src/generated/**"] },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Cap cyclomatic complexity everywhere (the "complexity" check).
  { rules: { complexity: ["error", 10] } },

  // App and client code run in the browser.
  {
    files: ["src/**/*.ts"],
    languageOptions: { globals: { ...globals.browser } },
  },

  // Build/codegen scripts run in Node.
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: { globals: { ...globals.node } },
  },
);
