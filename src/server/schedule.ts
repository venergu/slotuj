import { DAY_KINDS, STAFF_IDS, TODAY, type OpeningHours, type StaffId } from "@/data/salon";
import { plannedShift, type SalonPlan, type ShiftChange } from "@/features/salon/plan";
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
import { addDays, toDate, toIsoDate, workWeekOf, type IsoDate } from "@/lib/dates";
import { db } from "./db";
import { loadPlan } from "./salon";

const LEAVE_GONE = "Tej prośby już nie ma.";

async function loadBooked(): Promise<BookedTime[]> {
  const rows = await db.visit.findMany({
    where: {
      date: { gte: toDate(TODAY) },
      finishedAt: null,
      OR: [{ heldUntil: null }, { heldUntil: { gt: new Date() } }],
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

export async function loadLeaves(staffId?: StaffId): Promise<Leave[]> {
  const rows = await db.leave.findMany({
    where: { to: { gte: toDate(TODAY) }, staffId },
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

export async function loadSchedule(): Promise<Schedule> {
  const [plan, leaves, booked] = await Promise.all([loadPlan(), loadLeaves(), loadBooked()]);

  return {
    plan,
    leaves: leaves.map((leave) => ({
      ...leave,
      blocking:
        leave.status === "pending" ? leftOutside(plan, withLeave(plan, leave), booked) : [],
    })),
  };
}

async function findBlocking(before: SalonPlan, after: SalonPlan): Promise<string | null> {
  const outside = leftOutside(before, after, await loadBooked());

  return outside.length > 0 ? `${describeBlocking(outside.length)}.` : null;
}

export async function changeShifts(changes: readonly ShiftChange[]): Promise<string | null> {
  const plan = await loadPlan();
  const isReplaced = ({ staffId, date }: ShiftChange) =>
    changes.some((change) => change.staffId === staffId && change.date === date);
  const kept = plan.shiftChanges.filter((change) => !isReplaced(change));
  const problem = await findBlocking(plan, { ...plan, shiftChanges: [...kept, ...changes] });

  if (problem) return problem;

  await db.$transaction(
    changes.map(({ staffId, date, shift }) => {
      const id = { staffId, date: toDate(date) };
      const range = { startMinute: shift?.start ?? null, endMinute: shift?.end ?? null };

      return db.shiftChange.upsert({
        where: { staffId_date: id },
        create: { ...id, ...range },
        update: range,
      });
    }),
  );

  return null;
}

export async function copyToNextWeek(date: IsoDate): Promise<string | null> {
  const plan = await loadPlan();

  return changeShifts(
    workWeekOf(date).flatMap((day) =>
      STAFF_IDS.map((staffId) => ({
        staffId,
        date: addDays(day, 7),
        shift: plannedShift(plan, staffId, day),
      })),
    ),
  );
}

export async function changeOpening(opening: OpeningHours): Promise<string | null> {
  const plan = await loadPlan();
  const problem = await findBlocking(plan, { ...plan, opening });

  if (problem) return problem;

  await db.$transaction(
    DAY_KINDS.map((day) => {
      const range = {
        startMinute: opening[day]?.start ?? null,
        endMinute: opening[day]?.end ?? null,
      };

      return db.openingDay.upsert({ where: { day }, create: { day, ...range }, update: range });
    }),
  );

  return null;
}

export async function decideLeave(id: string, status: LeaveStatus): Promise<string | null> {
  const leave = (await loadLeaves()).find((candidate) => candidate.id === id);

  if (!leave) return LEAVE_GONE;

  if (status === "approved") {
    const plan = await loadPlan();
    const problem = await findBlocking(plan, withLeave(plan, leave));

    if (problem) return problem;
  }

  const { count } = await db.leave.updateMany({ where: { id }, data: { status } });

  return count === 1 ? null : LEAVE_GONE;
}

type LeaveDates = { from: IsoDate; to: IsoDate };

export async function requestLeave(staffId: StaffId, dates: LeaveDates): Promise<string | null> {
  const problem = findLeaveProblem(dates, await loadLeaves(staffId), TODAY);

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
