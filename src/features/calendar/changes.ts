import type { StaffId } from "@/data/salon";
import { formatTime } from "@/lib/time";
import type { SalonPlan } from "../salon/plan";
import { findObstacle, moveTo } from "./planner";
import type { Visit } from "./visit";

export type Change =
  | { kind: "move"; id: string; staffId: StaffId; start: number }
  | { kind: "add"; visit: Visit }
  | { kind: "cancel"; id: string };

type PlannedChange =
  | { ok: false; problem: string }
  | { ok: true; visits: readonly Visit[]; undo: Change | null; text: string };

function refuse(problem: string): PlannedChange {
  return { ok: false, problem };
}

function planAdding(plan: SalonPlan, visits: readonly Visit[], visit: Visit): PlannedChange {
  if (!visit.client.trim()) return refuse("Wpisz, kto przyjdzie.");

  const obstacle = findObstacle(plan, visits, visit);

  if (obstacle) return refuse(obstacle);

  return {
    ok: true,
    visits: [...visits, visit],
    undo: { kind: "cancel", id: visit.id },
    text: "Wizyta zapisana.",
  };
}

export function planChange(
  plan: SalonPlan,
  visits: readonly Visit[],
  change: Change,
): PlannedChange {
  if (change.kind === "add") return planAdding(plan, visits, change.visit);

  const visit = visits.find(({ id }) => id === change.id);

  if (!visit) return refuse("Tej wizyty już nie ma w kalendarzu.");
  if (visit.finished) return refuse("Zakończonej wizyty nie można już zmienić.");

  if (change.kind === "cancel") {
    return {
      ok: true,
      visits: visits.filter(({ id }) => id !== visit.id),
      undo: visit.paidByCard ? null : { kind: "add", visit },
      text: visit.paidByCard
        ? `Wizyta odwołana. Zaliczka ${visit.deposit} zł wraca na kartę.`
        : "Wizyta odwołana. Okienko znów świeci.",
    };
  }

  const moved = moveTo(visit, change);
  const obstacle = findObstacle(plan, visits, moved);

  if (obstacle) return refuse(obstacle);

  return {
    ok: true,
    visits: visits.map((candidate) => (candidate.id === visit.id ? moved : candidate)),
    undo: { kind: "move", id: visit.id, staffId: visit.staffId, start: visit.start },
    text: `${visit.client} ma teraz ${formatTime(moved.start)}. Mail wysłany.`,
  };
}
