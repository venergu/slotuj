import "dotenv/config";
import { db } from "./db";
import { sendReminders } from "./reminders";

sendReminders()
  .then((sent) => console.log(`Reminders sent: ${sent}`))
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
