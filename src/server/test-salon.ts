import { BRZYTWA, BRZYTWA_PLAN } from "@/data/brzytwa";
import { DEMO_SALONS } from "@/data/demo-salons";
import { insertSalon, removeSalons } from "./demo-data";

export const SALON_ID = BRZYTWA.id;

const [, NEIGHBOUR] = DEMO_SALONS;

export const NEIGHBOUR_ID = NEIGHBOUR.info.id;
export const NEIGHBOUR_PLAN = NEIGHBOUR.plan;

export async function resetSalon(): Promise<void> {
  await removeSalons();
  await insertSalon({ info: BRZYTWA, plan: BRZYTWA_PLAN, leaves: [], visits: [] });
}

export async function addNeighbour(): Promise<void> {
  await insertSalon({ ...NEIGHBOUR, visits: [] });
}
