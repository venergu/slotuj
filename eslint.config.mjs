import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { files: ["src/emails/**"], rules: { "@next/next/no-head-element": "off" } },
  globalIgnores([".next/**", ".open-next/**", "out/**", "build/**", "next-env.d.ts", "src/generated/**"]),
]);
