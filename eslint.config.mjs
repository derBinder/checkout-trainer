import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    "node_modules/**",
    ".next/**",
    ".next-docs/**",
    "out/**",
    "build/**",
    "coverage/**",
    ".claude/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
