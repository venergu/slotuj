import {
  BREAKS,
  NOW,
  SERVICES,
  shiftOn,
  STAFF,
  TODAY,
  type StaffId,
} from "@/data/salon";
import type { IsoDate } from "@/lib/dates";
import { formatRange, formatTime, overlaps, type TimeRange } from "@/lib/time";
import type { Visit } from "./visit";

export const STEP = 15;
const SHORTEST_GAP = 30;

export function visitRange({ start, serviceId }: Pick<Visit, "start" | "serviceId">): TimeRange {
  return { start, end: start + SERVICES[serviceId].minutes };
}

export function isFinished(visit: Visit): boolean {
  if (visit.finished || visit.date < TODAY) return true;

  return visit.date === TODAY && visitRange(visit).end <= NOW;
}

export function findObstacle(
  visits: readonly Visit[],
  candidate: Pick<Visit, "id" | "date" | "staffId" | "serviceId" | "start">,
): string | null {
  const { id, date, staffId } = candidate;
  const { name } = STAFF[staffId];
  const range = visitRange(candidate);
  const shift = shiftOn(staffId, date);

  if (!shift) return `${name} ma tego dnia wolne`;

  if (range.start < shift.start || range.end > shift.end) {
    return `${name} pracuje ${formatRange(shift)}`;
  }

  if (overlaps(range, BREAKS[staffId])) return `${name} ma wtedy przerwę`;

  const blocking = visits.find(
    (visit) =>
      visit.id !== id &&
      visit.date === date &&
      visit.staffId === staffId &&
      overlaps(range, visitRange(visit)),
  );

  if (!blocking) return null;

  return `Ten termin zajmuje już ${blocking.client}, ${formatTime(blocking.start)}`;
}

export function freeGaps(
  visits: readonly Visit[],
  date: IsoDate,
  staffId: StaffId,
): TimeRange[] {
  const shift = shiftOn(staffId, date);

  if (!shift || date < TODAY) return [];

  const busy = visits
    .filter((visit) => visit.date === date && visit.staffId === staffId)
    .map(visitRange)
    .concat(BREAKS[staffId], { start: shift.end, end: shift.end })
    .sort((a, b) => a.start - b.start);

  const nextStep = Math.ceil(NOW / STEP) * STEP;
  let freeFrom = date === TODAY ? Math.max(shift.start, nextStep) : shift.start;
  const gaps: TimeRange[] = [];

  for (const { start, end } of busy) {
    if (start - freeFrom >= SHORTEST_GAP) gaps.push({ start: freeFrom, end: start });

    freeFrom = Math.max(freeFrom, end);
  }

  return gaps;
}
