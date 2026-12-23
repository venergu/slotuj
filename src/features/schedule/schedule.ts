import type { StaffId } from "@/data/salon";
import { capitalize, countVisits } from "@/lib/polish";
import { formatDateSpan, formatDayMonth, weekdayOf, type IsoDate } from "@/lib/dates";
import { overlaps, type TimeRange } from "@/lib/time";
import { breakOn, shiftOn, type DaysOff, type SalonPlan } from "../salon/plan";

export type LeaveStatus = "pending" | "approved" | "rejected";
export type Leave = DaysOff & { id: string; status: LeaveStatus };
export type BookedTime = TimeRange & { staffId: StaffId; date: IsoDate };
export type LeaveRequest = Leave & { blocking: readonly BookedTime[] };
export type Schedule = { plan: SalonPlan; leaves: readonly LeaveRequest[] };

const LONGEST_LEAVE_DAYS = 60;
const MS_PER_DAY = 86_400_000;

function fits(plan: SalonPlan, { staffId, date, start, end }: BookedTime): boolean {
  const shift = shiftOn(plan, staffId, date);

  const pause = breakOn(plan, staffId, date);

  if (pause && overlaps({ start, end }, pause)) return false;

  return shift !== null && shift.start <= start && end <= shift.end;
}

export function leftOutside(
  before: SalonPlan,
  after: SalonPlan,
  booked: readonly BookedTime[],
): BookedTime[] {
  return booked.filter((visit) => fits(before, visit) && !fits(after, visit));
}

export function withLeave(plan: SalonPlan, leave: DaysOff): SalonPlan {
  return { ...plan, daysOff: [...plan.daysOff, leave] };
}

export function describeBlocking(count: number): string {
  const spelled = ["", "Jedną wizytę", "Dwie wizyty", "Trzy wizyty", "Cztery wizyty"][count];

  return `${spelled ?? countVisits(count)} trzeba najpierw przełożyć`;
}

export function describeLeave({ from, to }: Pick<DaysOff, "from" | "to">): string {
  if (from !== to) return formatDateSpan(from, to);

  return `${capitalize(weekdayOf(from).name)} ${formatDayMonth(from)}`;
}

type LeaveDates = Pick<DaysOff, "from" | "to">;

export function findLeaveProblem(
  { from, to }: LeaveDates,
  taken: readonly Leave[],
  today: IsoDate,
): string | null {
  const days = (Date.parse(to) - Date.parse(from)) / MS_PER_DAY + 1;

  if (from < today) return "Urlop nie może zaczynać się w przeszłości.";
  if (days < 1) return "Ostatni dzień nie może być przed pierwszym.";
  if (days > LONGEST_LEAVE_DAYS) return "Jedna prośba może objąć najwyżej 60 dni.";

  const repeated = taken.some(
    (leave) => leave.status !== "rejected" && leave.from <= to && from <= leave.to,
  );

  return repeated ? "Masz już prośbę o urlop w tych dniach." : null;
}
