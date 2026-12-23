import type { StaffId } from "@/data/salon";
import type { Moment } from "@/lib/clock";
import type { IsoDate } from "@/lib/dates";
import { formatRange, formatTime, overlaps, type TimeRange } from "@/lib/time";
import { breakOn, dayFrame, isOnLeave, shiftOn, type SalonPlan } from "../salon/plan";
import type { Visit } from "./visit";

export const STEP = 15;
const SHORTEST_GAP = 30;

export function blockedRange({ start, end, pauseAfter }: Visit): TimeRange {
  return { start, end: end + pauseAfter };
}

export function boardFrame(plan: SalonPlan, visits: readonly Visit[]): TimeRange {
  const frame = dayFrame(plan);

  return {
    start: Math.floor(Math.min(frame.start, ...visits.map(({ start }) => start)) / 60) * 60,
    end: Math.max(frame.end, ...visits.map(({ end }) => end)),
  };
}

export function moveTo(visit: Visit, { staffId, start }: Pick<Visit, "staffId" | "start">): Visit {
  return { ...visit, staffId, start, end: start + visit.end - visit.start };
}

export function isFinished(visit: Visit, now: Moment): boolean {
  if (visit.finished || visit.date < now.date) return true;

  return visit.date === now.date && visit.end <= now.minute;
}

export function findObstacle(
  plan: SalonPlan,
  visits: readonly Visit[],
  candidate: Visit,
): string | null {
  const { id, date, staffId, serviceId } = candidate;
  const member = plan.team.find((known) => known.id === staffId);

  if (!member) return "Tej osoby nie ma w zespole";

  const { name } = member;
  const service = plan.services.find((known) => known.id === serviceId);
  const shift = shiftOn(plan, staffId, date);
  const pause = breakOn(plan, staffId, date);

  if (service && !service.staff.includes(staffId)) return `${name} nie wykonuje tej usługi`;
  if (isOnLeave(plan, staffId, date)) return `${name} ma wtedy urlop`;
  if (!shift) return `${name} ma tego dnia wolne`;

  if (candidate.start < shift.start || candidate.end > shift.end) {
    return `${name} pracuje ${formatRange(shift)}`;
  }

  if (pause && overlaps(candidate, pause)) return `${name} ma wtedy przerwę`;

  const blocking = visits.find(
    (visit) =>
      visit.id !== id &&
      visit.date === date &&
      visit.staffId === staffId &&
      overlaps(blockedRange(candidate), blockedRange(visit)),
  );

  if (!blocking) return null;

  return `Ten termin zajmuje już ${blocking.client}, ${formatTime(blocking.start)}`;
}

export function freeGaps(
  plan: SalonPlan,
  visits: readonly Visit[],
  date: IsoDate,
  staffId: StaffId,
  now: Moment,
): TimeRange[] {
  const shift = shiftOn(plan, staffId, date);
  const pause = breakOn(plan, staffId, date);

  if (!shift || date < now.date) return [];

  const busy = visits
    .filter((visit) => visit.date === date && visit.staffId === staffId)
    .map(blockedRange)
    .concat(pause ?? [], { start: shift.end, end: shift.end })
    .sort((a, b) => a.start - b.start);

  const nextStep = Math.ceil(now.minute / STEP) * STEP;
  let freeFrom = date === now.date ? Math.max(shift.start, nextStep) : shift.start;
  const gaps: TimeRange[] = [];

  for (const { start, end } of busy) {
    if (start - freeFrom >= SHORTEST_GAP) gaps.push({ start: freeFrom, end: start });

    freeFrom = Math.max(freeFrom, end);
  }

  return gaps;
}
