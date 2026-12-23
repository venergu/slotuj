import { execFileSync } from "node:child_process";

const PRISMA_CLI = "node_modules/prisma/build/index.js";

export default function prepareTestDatabase() {
  const url = process.env.TEST_DATABASE_URL;

  if (!url) throw new Error("Set TEST_DATABASE_URL, see .env.example.");
  if (url === process.env.DATABASE_URL) throw new Error("Tests need a separate database.");

  execFileSync(process.execPath, [PRISMA_CLI, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}
