import "dotenv/config";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const NO_EMAILS = { RESEND_API_KEY: "", EMAIL_FOLDER: "" };

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          env: NO_EMAILS,
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.db.test.ts"],
          setupFiles: "./src/lib/test-clock.ts",
        },
      },
      {
        extends: true,
        test: {
          name: "db",
          include: ["src/**/*.db.test.ts"],
          globalSetup: "./src/server/test-database.ts",
          fileParallelism: false,
          env: { ...NO_EMAILS, DATABASE_URL: process.env.TEST_DATABASE_URL ?? "" },
          setupFiles: ["./src/lib/test-clock.ts", "./src/server/test-after.ts"],
        },
      },
    ],
  },
});
