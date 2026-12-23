import {
  OPENING,
  type DayKind,
  type OpeningHours,
  type Shift,
  type StaffId,
} from "@/data/salon";
import { weekdayIndex, type IsoDate } from "@/lib/dates";
import { overlaps, type TimeRange } from "@/lib/time";
import type { Category } from "./category";

export type SalonInfo = {
  id: string;
  name: string;
  category: Category;
  street: string;
  city: string;
  about: string;
};

export type TeamMember = {
  id: StaffId;
  name: string;
  pause: TimeRange | null;
  week: readonly Shift[];
  leftOn?: IsoDate;
};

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
  team: readonly TeamMember[];
  services: readonly Service[];
  opening: OpeningHours;
  shiftChanges: readonly ShiftChange[];
  daysOff: readonly DaysOff[];
};

type Named = Pick<TeamMember, "id" | "name">;

export function nameOf(team: readonly Named[], staffId: StaffId): string {
  return team.find(({ id }) => id === staffId)?.name ?? "Ktoś z zespołu";
}

export function hasLeft({ leftOn }: Pick<TeamMember, "leftOn">, date: IsoDate): boolean {
  return leftOn !== undefined && leftOn <= date;
}

export function teamOn({ team }: Pick<SalonPlan, "team">, date: IsoDate): TeamMember[] {
  return team.filter((member) => !hasLeft(member, date));
}

export function currentTeam({ team }: Pick<SalonPlan, "team">): TeamMember[] {
  return team.filter(({ leftOn }) => leftOn === undefined);
}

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
  const member = plan.team.find(({ id }) => id === staffId);

  if (member && hasLeft(member, date)) return null;

  const change = plan.shiftChanges.find(
    (candidate) => candidate.staffId === staffId && candidate.date === date,
  );

  if (change) return change.shift;

  return member?.week[weekdayIndex(date)] ?? null;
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
    team: plan.team.filter(({ id }) => id === staffId),
    services: [],
    opening: plan.opening,
    shiftChanges: plan.shiftChanges.filter(isOwn),
    daysOff: plan.daysOff.filter(isOwn),
  };
}

export function dayOffLabel(plan: SalonPlan, staffId: StaffId, date: IsoDate): string {
  const member = plan.team.find(({ id }) => id === staffId);

  if (member && hasLeft(member, date)) return "Poza zespołem";
  if (!openingOn(plan, date)) return "Zamknięte";

  return isOnLeave(plan, staffId, date) ? "Urlop" : "Wolne";
}

export function breakOn(plan: SalonPlan, staffId: StaffId, date: IsoDate): TimeRange | null {
  const shift = shiftOn(plan, staffId, date);

  const pause = plan.team.find(({ id }) => id === staffId)?.pause ?? null;

  return shift && pause && overlaps(shift, pause) ? pause : null;
}
