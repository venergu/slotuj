import { DAY_KINDS, type OpeningHours, type StaffId } from "@/data/salon";
import { currentTeam, plannedShift, type SalonPlan, type ShiftChange } from "@/features/salon/plan";
import {
  describeBlocking,
  findLeaveProblem,
  leftOutside,
  withLeave,
  type BookedTime,
  type Leave,
  type LeaveStatus,
  type Schedule,
} from "@/features/schedule/schedule";
import { clock } from "@/lib/clock";
import { addDays, toDate, toIsoDate, workWeekOf, type IsoDate } from "@/lib/dates";
import { db, type Source } from "./db";
import { loadPlan } from "./salon";
import { whilePlanning } from "./salon-lock";

const LEAVE_GONE = "Tej prośby już nie ma.";
const NOT_IN_TEAM = "Tej osoby nie ma w zespole.";

async function loadBooked(
  salonId: string,
  now: Date,
  source: Source = db,
): Promise<BookedTime[]> {
  const rows = await source.visit.findMany({
    where: {
      staff: { salonId },
      date: { gte: toDate(clock().date) },
      finishedAt: null,
      cancelledAt: null,
      OR: [{ heldUntil: null }, { heldUntil: { gt: now } }],
    },
    select: { staffId: true, date: true, startMinute: true, endMinute: true },
    orderBy: [{ date: "asc" }, { startMinute: "asc" }],
  });

  return rows.map(({ staffId, date, startMinute, endMinute }) => ({
    staffId,
    date: toIsoDate(date),
    start: startMinute,
    end: endMinute,
  }));
}

type LeaveFilter = { staffId: StaffId } | { staff: { salonId: string } };

async function findLeaves(filter: LeaveFilter, source: Source = db): Promise<Leave[]> {
  const rows = await source.leave.findMany({
    where: { to: { gte: toDate(clock().date) }, ...filter },
    orderBy: [{ from: "asc" }, { createdAt: "asc" }],
  });

  return rows.map(({ id, status, from, to, ...row }) => ({
    id,
    status,
    staffId: row.staffId,
    from: toIsoDate(from),
    to: toIsoDate(to),
  }));
}

export function loadLeaves(staffId: StaffId): Promise<Leave[]> {
  return findLeaves({ staffId });
}

export async function loadSchedule(salonId: string): Promise<Schedule> {
  const [plan, leaves, booked] = await Promise.all([
    loadPlan(salonId),
    findLeaves({ staff: { salonId } }),
    loadBooked(salonId, new Date()),
  ]);

  return {
    plan,
    leaves: leaves.map((leave) => ({
      ...leave,
      blocking:
        leave.status === "pending" ? leftOutside(plan, withLeave(plan, leave), booked) : [],
    })),
  };
}

type PlanChange = { salonId: string; before: SalonPlan; after: SalonPlan };

export async function dropExpiredHolds(source: Source, salonId: string, now: Date): Promise<void> {
  await source.visit.deleteMany({ where: { staff: { salonId }, heldUntil: { lte: now } } });
}

export async function findBlocking(
  source: Source,
  { salonId, before, after }: PlanChange,
): Promise<string | null> {
  const now = new Date();

  await dropExpiredHolds(source, salonId, now);

  const outside = leftOutside(before, after, await loadBooked(salonId, now, source));

  return outside.length > 0 ? `${describeBlocking(outside.length)}.` : null;
}

export async function changeShifts(
  salonId: string,
  changes: readonly ShiftChange[],
): Promise<string | null> {
  return whilePlanning(salonId, async (transaction) => {
    const plan = await loadPlan(salonId, transaction);
    const isKnown = ({ staffId }: ShiftChange) => currentTeam(plan).some(({ id }) => id === staffId);

    if (!changes.every(isKnown)) return NOT_IN_TEAM;

    const isReplaced = ({ staffId, date }: ShiftChange) =>
      changes.some((change) => change.staffId === staffId && change.date === date);
    const kept = plan.shiftChanges.filter((change) => !isReplaced(change));
    const after = { ...plan, shiftChanges: [...kept, ...changes] };
    const problem = await findBlocking(transaction, { salonId, before: plan, after });

    if (problem) return problem;

    for (const { staffId, date, shift } of changes) {
      const id = { staffId, date: toDate(date) };
      const range = { startMinute: shift?.start ?? null, endMinute: shift?.end ?? null };

      await transaction.shiftChange.upsert({
        where: { staffId_date: id },
        create: { ...id, ...range },
        update: range,
      });
    }

    return null;
  });
}

export async function copyToNextWeek(salonId: string, date: IsoDate): Promise<string | null> {
  const plan = await loadPlan(salonId);

  return changeShifts(
    salonId,
    workWeekOf(date).flatMap((day) =>
      currentTeam(plan).map(({ id: staffId }) => ({
        staffId,
        date: addDays(day, 7),
        shift: plannedShift(plan, staffId, day),
      })),
    ),
  );
}

export async function changeOpening(
  salonId: string,
  opening: OpeningHours,
): Promise<string | null> {
  return whilePlanning(salonId, async (transaction) => {
    const before = await loadPlan(salonId, transaction);
    const after = { ...before, opening };
    const problem = await findBlocking(transaction, { salonId, before, after });

    if (problem) return problem;

    for (const day of DAY_KINDS) {
      const range = {
        startMinute: opening[day]?.start ?? null,
        endMinute: opening[day]?.end ?? null,
      };

      await transaction.openingDay.upsert({
        where: { salonId_day: { salonId, day } },
        create: { salonId, day, ...range },
        update: range,
      });
    }

    return null;
  });
}

export async function decideLeave(
  salonId: string,
  id: string,
  status: LeaveStatus,
): Promise<string | null> {
  return whilePlanning(salonId, async (transaction) => {
    const leaves = await findLeaves({ staff: { salonId } }, transaction);
    const leave = leaves.find((candidate) => candidate.id === id);

    if (!leave) return LEAVE_GONE;

    if (status === "approved") {
      const before = await loadPlan(salonId, transaction);
      const after = withLeave(before, leave);
      const problem = await findBlocking(transaction, { salonId, before, after });

      if (problem) return problem;
    }

    const { count } = await transaction.leave.updateMany({ where: { id }, data: { status } });

    return count === 1 ? null : LEAVE_GONE;
  });
}

type LeaveDates = { from: IsoDate; to: IsoDate };

export async function requestLeave(staffId: StaffId, dates: LeaveDates): Promise<string | null> {
  const problem = findLeaveProblem(dates, await loadLeaves(staffId), clock().date);

  if (problem) return problem;

  await db.leave.create({
    data: { staffId, from: toDate(dates.from), to: toDate(dates.to) },
  });

  return null;
}

export async function withdrawLeave(id: string, staffId: StaffId): Promise<boolean> {
  const { count } = await db.leave.deleteMany({ where: { id, staffId, status: "pending" } });

  return count === 1;
}
