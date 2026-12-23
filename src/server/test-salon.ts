import { DEMO_SERVICES } from "@/data/demo-plan";
import { db } from "./db";

export async function resetSalon(): Promise<void> {
  await db.$transaction([
    db.visit.deleteMany(),
    db.service.deleteMany(),
    db.shiftChange.deleteMany(),
    db.openingDay.deleteMany(),
    db.leave.deleteMany(),
    db.service.createMany({
      data: DEMO_SERVICES.map((service) => ({ ...service, staff: [...service.staff] })),
    }),
  ]);
}
