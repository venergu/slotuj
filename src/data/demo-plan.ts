import type { DaysOff } from "@/features/salon/plan";
import { BRZYTWA_PLAN } from "./brzytwa";

export const DEMO_PLAN = BRZYTWA_PLAN;

export const DEMO_SERVICES = DEMO_PLAN.services;

export const DEMO_LEAVES: readonly DaysOff[] = [
  { staffId: "igor", from: "2027-01-25", to: "2027-01-30" },
  { staffId: "marta", from: "2027-02-05", to: "2027-02-05" },
];
