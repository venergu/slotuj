import { BRZYTWA, BRZYTWA_PLAN } from "@/data/brzytwa";
import { demoSalons } from "@/data/demo-salons";
import { db } from "./db";
import { insertSalon } from "./demo-data";

export const SALON_ID = BRZYTWA.id;

const [, NEIGHBOUR] = demoSalons("2027-01-13");

export const NEIGHBOUR_ID = NEIGHBOUR.info.id;
export const NEIGHBOUR_PLAN = NEIGHBOUR.plan;

async function removeSalons(): Promise<void> {
  await db.$transaction([
    db.visit.deleteMany(),
    db.service.deleteMany(),
    db.staff.deleteMany(),
    db.salon.deleteMany(),
  ]);
}

export async function resetSalon(): Promise<void> {
  await removeSalons();
  await insertSalon({ info: BRZYTWA, plan: BRZYTWA_PLAN, leaves: [], visits: [] });
}

export async function addNeighbour(): Promise<void> {
  await insertSalon({ ...NEIGHBOUR, visits: [] });
}
