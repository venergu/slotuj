import type { DaysOff } from "@/features/salon/plan";
import { addDays, mondayOf, type IsoDate } from "@/lib/dates";
import { BRZYTWA_PLAN } from "./brzytwa";

export const DEMO_PLAN = BRZYTWA_PLAN;

export const DEMO_SERVICES = DEMO_PLAN.services;

export function demoLeaves(today: IsoDate): DaysOff[] {
  const monday = mondayOf(today);
  const martaDayOff = addDays(monday, 25);

  return [
    { staffId: "igor", from: addDays(monday, 14), to: addDays(monday, 19) },
    { staffId: "marta", from: martaDayOff, to: martaDayOff },
  ];
}
