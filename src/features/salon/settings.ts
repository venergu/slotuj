import type { StaffId } from "@/data/salon";
import { currentTeam, type SalonInfo, type SalonPlan } from "./plan";

export type Access = { kind: "account"; email: string } | { kind: "invited" };

export type SalonSettings = {
  info: SalonInfo;
  published: boolean;
  plan: SalonPlan;
  access: Readonly<Partial<Record<StaffId, Access>>>;
};

export type Readiness = { hasTeam: boolean; hasService: boolean };

export function readiness(plan: SalonPlan): Readiness {
  const working = currentTeam(plan).filter(({ week }) => week.some((shift) => shift !== null));
  const ids = new Set(working.map(({ id }) => id));

  return {
    hasTeam: working.length > 0,
    hasService: plan.services.some(({ online, staff }) => online && staff.some((id) => ids.has(id))),
  };
}

export function findPublishProblem(plan: SalonPlan): string | null {
  const { hasTeam, hasService } = readiness(plan);

  if (!hasTeam) return "Najpierw dodaj kogoś, kto przyjmuje klientów, i wpisz godziny pracy.";
  if (!hasService) return "Najpierw dodaj usługę i włącz ją online.";

  return null;
}
