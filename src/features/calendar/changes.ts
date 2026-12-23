import type { StaffId } from "@/data/salon";
import { formatTime } from "@/lib/time";
import { findObstacle } from "./planner";
import type { Visit } from "./visit";

export type Change =
  | { kind: "move"; id: string; staffId: StaffId; start: number }
  | { kind: "add"; visit: Visit }
  | { kind: "cancel"; id: string };

type PlannedChange =
  | { ok: false; problem: string }
  | { ok: true; visits: readonly Visit[]; undo: Change; text: string };

function refuse(problem: string): PlannedChange {
  return { ok: false, problem };
}

function planAdding(visits: readonly Visit[], visit: Visit): PlannedChange {
  if (!visit.client.trim()) return refuse("Wpisz, kto przyjdzie.");

  const obstacle = findObstacle(visits, visit);

  if (obstacle) return refuse(obstacle);

  return {
    ok: true,
    visits: [...visits, visit],
    undo: { kind: "cancel", id: visit.id },
    text: "Wizyta zapisana.",
  };
}

export function planChange(visits: readonly Visit[], change: Change): PlannedChange {
  if (change.kind === "add") return planAdding(visits, change.visit);

  const visit = visits.find(({ id }) => id === change.id);

  if (!visit) return refuse("Tej wizyty już nie ma w kalendarzu.");
  if (visit.finished) return refuse("Zakończonej wizyty nie można już zmienić.");

  if (change.kind === "cancel") {
    return {
      ok: true,
      visits: visits.filter(({ id }) => id !== visit.id),
      undo: { kind: "add", visit },
      text: "Wizyta odwołana. Okienko znów świeci.",
    };
  }

  const moved = { ...visit, staffId: change.staffId, start: change.start };
  const obstacle = findObstacle(visits, moved);

  if (obstacle) return refuse(obstacle);

  return {
    ok: true,
    visits: visits.map((candidate) => (candidate.id === visit.id ? moved : candidate)),
    undo: { kind: "move", id: visit.id, staffId: visit.staffId, start: visit.start },
    text: `${visit.client} ma teraz ${formatTime(moved.start)}. Mail wysłany.`,
  };
}
