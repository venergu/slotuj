import type { DaysOff, SalonPlan, Service } from "@/features/salon/plan";
import { SERVICE_IDS, SERVICES, STAFF_IDS, USUAL_OPENING } from "./salon";

export const DEMO_SERVICES: readonly Service[] = [
  ...SERVICE_IDS.map((id) => ({
    ...SERVICES[id],
    id,
    staff: STAFF_IDS,
    online: true,
    pauseAfter: 0,
  })),
  {
    id: "homeVisit",
    name: "Strzyżenie w domu klienta",
    minutes: 90,
    price: 220,
    deposit: 0,
    staff: ["marta"],
    online: false,
    pauseAfter: 0,
  },
];

export const DEMO_LEAVES: readonly DaysOff[] = [
  { staffId: "igor", from: "2027-01-25", to: "2027-01-30" },
  { staffId: "marta", from: "2027-02-05", to: "2027-02-05" },
];

export const DEMO_PLAN: SalonPlan = {
  services: DEMO_SERVICES,
  opening: USUAL_OPENING,
  shiftChanges: [],
  daysOff: [],
};
