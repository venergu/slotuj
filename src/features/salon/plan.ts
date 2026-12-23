import {
  BREAKS,
  OPENING,
  usualShift,
  type DayKind,
  type OpeningHours,
  type Shift,
  type StaffId,
} from "@/data/salon";
import { weekdayIndex, type IsoDate } from "@/lib/dates";
import { overlaps, type TimeRange } from "@/lib/time";

export type Service = {
  id: string;
  name: string;
  minutes: number;
  price: number;
  deposit: number;
  pauseAfter: number;
  staff: readonly StaffId[];
  online: boolean;
};

export type ShiftChange = { staffId: StaffId; date: IsoDate; shift: Shift };
export type DaysOff = { staffId: StaffId; from: IsoDate; to: IsoDate };

export type SalonPlan = {
  services: readonly Service[];
  opening: OpeningHours;
  shiftChanges: readonly ShiftChange[];
  daysOff: readonly DaysOff[];
};

const SUNDAY = 0;
const SATURDAY = 6;

function dayKind(date: IsoDate): DayKind {
  const weekday = weekdayIndex(date);

  if (weekday === SUNDAY) return "sunday";

  return weekday === SATURDAY ? "saturday" : "weekdays";
}

export function openingOn({ opening }: Pick<SalonPlan, "opening">, date: IsoDate) {
  return opening[dayKind(date)];
}

export function dayFrame({ opening }: Pick<SalonPlan, "opening">): TimeRange {
  const open = [opening.weekdays, opening.saturday, opening.sunday].filter((day) => day !== null);

  if (open.length === 0) return OPENING;

  return {
    start: Math.min(...open.map(({ start }) => start)),
    end: Math.max(...open.map(({ end }) => end)),
  };
}

export function isOnLeave(plan: SalonPlan, staffId: StaffId, date: IsoDate): boolean {
  return plan.daysOff.some(
    (leave) => leave.staffId === staffId && leave.from <= date && date <= leave.to,
  );
}

export function plannedShift(plan: SalonPlan, staffId: StaffId, date: IsoDate): Shift {
  const change = plan.shiftChanges.find(
    (candidate) => candidate.staffId === staffId && candidate.date === date,
  );

  return change ? change.shift : usualShift(staffId, date);
}

export function shiftOn(plan: SalonPlan, staffId: StaffId, date: IsoDate): Shift {
  const planned = plannedShift(plan, staffId, date);
  const opening = openingOn(plan, date);

  if (!planned || !opening || isOnLeave(plan, staffId, date)) return null;

  const start = Math.max(planned.start, opening.start);
  const end = Math.min(planned.end, opening.end);

  return start < end ? { start, end } : null;
}

export function ownPlan(plan: SalonPlan, staffId: StaffId): SalonPlan {
  const isOwn = (entry: { staffId: StaffId }) => entry.staffId === staffId;

  return {
    services: [],
    opening: plan.opening,
    shiftChanges: plan.shiftChanges.filter(isOwn),
    daysOff: plan.daysOff.filter(isOwn),
  };
}

export function dayOffLabel(plan: SalonPlan, staffId: StaffId, date: IsoDate): string {
  if (!openingOn(plan, date)) return "Zamknięte";

  return isOnLeave(plan, staffId, date) ? "Urlop" : "Wolne";
}

export function breakOn(plan: SalonPlan, staffId: StaffId, date: IsoDate): TimeRange | null {
  const shift = shiftOn(plan, staffId, date);

  return shift && overlaps(shift, BREAKS[staffId]) ? BREAKS[staffId] : null;
}
