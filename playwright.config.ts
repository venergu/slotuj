import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const SITE = `http://localhost:${PORT}`;
const PREPARE = ["prisma migrate deploy", "prisma db seed", "next build"];

function browserDatabase(): string {
  const saved = process.env.TEST_DATABASE_URL;

  if (!saved) throw new Error("Set TEST_DATABASE_URL, see .env.example.");

  const url = new URL(saved);

  url.pathname += "_e2e";

  return url.href;
}

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: 2,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    channel: "chrome",
    baseURL: SITE,
    locale: "pl-PL",
    timezoneId: "Europe/Warsaw",
    actionTimeout: 10_000,
    trace: "retain-on-failure",
  },
  webServer: {
    command: [...PREPARE, `next start -p ${PORT}`].map((step) => `npx ${step}`).join(" && "),
    url: SITE,
    timeout: 300_000,
    env: {
      DATABASE_URL: browserDatabase(),
      BETTER_AUTH_URL: SITE,
      BETTER_AUTH_SECRET: "only-for-browser-tests-on-localhost",
      DEMO_PASSWORD: "okienko-demo",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
      STRIPE_SECRET_KEY: "",
      STRIPE_PUBLISHABLE_KEY: "",
      STRIPE_WEBHOOK_SECRET: "",
      RESEND_API_KEY: "",
      EMAIL_FOLDER: "",
      CRON_SECRET: "",
    },
  },
});
