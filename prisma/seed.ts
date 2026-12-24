import "dotenv/config";
import { db } from "@/server/db";
import { refreshDemo } from "@/server/demo-data";

const password = process.env.DEMO_PASSWORD;

refreshDemo(password)
  .then((salons) => {
    console.log(`Demo salons saved: ${salons}`);
    if (!password) console.log("DEMO_PASSWORD is empty, demo accounts skipped");
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
