import { execFileSync } from "node:child_process";
import { withoutPooler } from "@/lib/database-address";
import { readStripeKey } from "@/lib/stripe-key";
import { db } from "@/server/db";
import { refreshDemo } from "@/server/demo-data";

const PRISMA_CLI = "node_modules/prisma/build/index.js";
const NO_DATABASE = "No database yet. Set DATABASE_URL first.";

async function prepare() {
  const { DATABASE_URL, DEMO_PASSWORD } = process.env;

  readStripeKey(process.env);

  if (!DATABASE_URL) throw new Error(NO_DATABASE);

  execFileSync(process.execPath, [PRISMA_CLI, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: withoutPooler(DATABASE_URL) },
    stdio: "inherit",
  });

  if (DEMO_PASSWORD) console.log(`Demo salons saved: ${await refreshDemo(DEMO_PASSWORD)}`);
}

prepare()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
