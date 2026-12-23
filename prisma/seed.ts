import "dotenv/config";
import { DEMO_VISITS } from "@/data/demo-visits";
import { SERVICES } from "@/data/salon";
import { toDate } from "@/lib/dates";
import { db } from "@/server/db";

async function seed() {
  const data = DEMO_VISITS.map(({ date, staffId, serviceId, start, client, depositPaid }) => ({
    date: toDate(date),
    staffId,
    serviceId,
    startMinute: start,
    endMinute: start + SERVICES[serviceId].minutes,
    clientName: client,
    depositPaid,
  }));

  await db.$transaction([db.visit.deleteMany(), db.visit.createMany({ data })]);
  console.log(`Demo visits saved: ${data.length}`);
}

seed()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
