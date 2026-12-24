import type { Shift, StaffId } from "@/data/salon";
import type { MemberValues } from "@/features/salon/member-form";
import { currentTeam } from "@/features/salon/plan";
import { describeBlocking } from "@/features/schedule/schedule";
import type { Prisma } from "@/generated/prisma/client";
import { clock } from "@/lib/clock";
import { addDays, toDate, toIsoDate } from "@/lib/dates";
import { db, type Source } from "./db";
import { lockMember } from "./invitations";
import { loadPlan } from "./salon";
import { whilePlanning } from "./salon-lock";
import { dropExpiredHolds, findBlocking } from "./schedule";

const LARGEST_TEAM = 20;
const TEAM_FULL = "W zespole może być najwyżej 20 osób.";
const NOT_IN_TEAM = "Tej osoby nie ma w zespole.";
const HAS_ACCOUNT = "Ta osoba ma konto pracownika. Najpierw odbierz jej dostęp.";

export function toShiftRows(week: readonly Shift[]) {
  return week.flatMap((shift, weekday) =>
    shift ? [{ weekday, startMinute: shift.start, endMinute: shift.end }] : [],
  );
}

function toPauseColumns({ pause }: MemberValues) {
  return { pauseStart: pause?.start ?? null, pauseEnd: pause?.end ?? null };
}

export async function addMember(salonId: string, values: MemberValues): Promise<string | null> {
  if (currentTeam(await loadPlan(salonId)).length >= LARGEST_TEAM) return TEAM_FULL;

  await db.staff.create({
    data: {
      id: crypto.randomUUID(),
      salonId,
      name: values.name,
      ...toPauseColumns(values),
      usualShifts: { create: toShiftRows(values.week) },
    },
  });

  return null;
}

export async function updateMember(
  salonId: string,
  id: StaffId,
  values: MemberValues,
): Promise<string | null> {
  return whilePlanning(salonId, async (transaction) => {
    const before = await loadPlan(salonId, transaction);

    if (!currentTeam(before).some((member) => member.id === id)) return NOT_IN_TEAM;

    const team = before.team.map((member) => (member.id === id ? { ...member, ...values } : member));
    const after = { ...before, team };
    const problem = await findBlocking(transaction, { salonId, before, after });

    if (problem) return problem;

    await transaction.staff.update({
      where: { id, salonId },
      data: {
        name: values.name,
        ...toPauseColumns(values),
        usualShifts: { deleteMany: {}, create: toShiftRows(values.week) },
      },
    });

    return null;
  });
}

function upcomingVisits(now: Date): Prisma.VisitWhereInput {
  const { date, minute } = clock();
  const today = toDate(date);

  return {
    cancelledAt: null,
    finishedAt: null,
    AND: [
      { OR: [{ heldUntil: null }, { heldUntil: { gt: now } }] },
      { OR: [{ date: { gt: today } }, { date: today, endMinute: { gt: minute } }] },
    ],
  };
}

async function firstDayWithout(source: Source, staffId: StaffId) {
  const { _max } = await source.visit.aggregate({
    where: { staffId, cancelledAt: null, heldUntil: null },
    _max: { date: true },
  });
  const today = clock().date;
  const dayAfterLast = _max.date && addDays(toIsoDate(_max.date), 1);

  return dayAfterLast && dayAfterLast > today ? dayAfterLast : today;
}

export async function removeMember(salonId: string, id: StaffId): Promise<string | null> {
  return whilePlanning(salonId, async (transaction) => {
    await lockMember(transaction, id);

    const now = new Date();

    await dropExpiredHolds(transaction, salonId, now);

    const upcoming = upcomingVisits(now);
    const member = await transaction.staff.findFirst({
      where: { id, salonId, leftOn: null },
      select: { _count: { select: { users: true, visits: { where: upcoming } } } },
    });

    if (!member) return NOT_IN_TEAM;
    if (member._count.users > 0) return HAS_ACCOUNT;
    if (member._count.visits > 0) return `${describeBlocking(member._count.visits)}.`;

    const leftOn = toDate(await firstDayWithout(transaction, id));

    await transaction.staff.update({ where: { id, salonId }, data: { leftOn } });
    await transaction.invitation.deleteMany({ where: { staffId: id } });
    await transaction.leave.deleteMany({ where: { staffId: id, status: "pending" } });
    await transaction.$executeRaw`
      UPDATE "services"
      SET "staff" = array_remove("staff", ${id}),
          "online" = "online" AND cardinality(array_remove("staff", ${id})) > 0
      WHERE "salon_id" = ${salonId} AND ${id} = ANY("staff")`;

    return null;
  });
}
