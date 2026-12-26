import { planChange, type Change } from "@/features/calendar/changes";
import { blockedRange } from "@/features/calendar/planner";
import type { Visit } from "@/features/calendar/visit";
import type { SalonPlan } from "@/features/salon/plan";
import { Prisma } from "@/generated/prisma/client";
import { toDate, weekOf, type IsoDate } from "@/lib/dates";
import { overlaps } from "@/lib/time";
import { cancelVisit } from "./cancelling";
import { db, type Source } from "./db";
import { loadPlan } from "./salon";
import { whileBooking } from "./salon-lock";
import { tellClient } from "./visit-emails";
import { BOOKED, loadVisits, removeExpiredHolds } from "./visits";
import { tellWaitingLater } from "./waitlist";

export type SavedChange = {
  problem: string | null;
  visits: readonly Visit[];
  plan: SalonPlan;
};

const EXCLUSION_VIOLATION = "23P01";
const DEADLOCK_CODE = "P2034";
const SERVICE_GONE = "Tej usługi już nie ma w cenniku.";
const NOT_REFUNDED = "Nie udało się zwrócić zaliczki, więc wizyta zostaje. Spróbuj za chwilę.";
const HELD_BY_CLIENT = "Klient właśnie rezerwuje ten termin przez internet.";
const SLOT_TAKEN = "Ktoś właśnie zajął ten termin. Wybierz inny.";

export function lostRace(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;

  return error.code === DEADLOCK_CODE || error.message.includes(EXCLUSION_VIOLATION);
}

async function isHeldByClient(source: Source, visit: Visit): Promise<boolean> {
  const holds = await source.visit.findMany({
    where: {
      date: toDate(visit.date),
      staffId: visit.staffId,
      heldUntil: { gt: new Date() },
    },
    select: { startMinute: true, endMinute: true, pauseAfter: true },
  });

  return holds.some(({ startMinute, endMinute, pauseAfter }) =>
    overlaps(blockedRange(visit), { start: startMinute, end: endMinute + pauseAfter }),
  );
}

async function restoreVisit(source: Source, salonId: string, visit: Visit): Promise<boolean> {
  const { count } = await source.visit.updateMany({
    where: {
      id: visit.id,
      staff: { salonId },
      cancelledAt: { not: null },
      OR: [{ paymentId: null }, { depositPaid: false }],
    },
    data: {
      staffId: visit.staffId,
      date: toDate(visit.date),
      startMinute: visit.start,
      endMinute: visit.end,
      cancelledAt: null,
      refundedAt: null,
      remindedAt: null,
    },
  });

  return count === 1;
}

async function addVisit(source: Source, visit: Visit): Promise<boolean> {
  const { count } = await source.visit.createMany({
    data: {
      id: visit.id,
      date: toDate(visit.date),
      staffId: visit.staffId,
      serviceId: visit.serviceId,
      serviceName: visit.serviceName,
      price: visit.price,
      deposit: visit.deposit,
      pauseAfter: visit.pauseAfter,
      startMinute: visit.start,
      endMinute: visit.end,
      clientName: visit.client.trim(),
      clientEmail: visit.email,
      depositPaid: visit.depositPaid,
    },
    skipDuplicates: true,
  });

  return count === 1;
}

async function moveVisit(source: Source, visit: Visit): Promise<boolean> {
  const { count } = await source.visit.updateMany({
    where: { id: visit.id, ...BOOKED, finishedAt: null },
    data: { staffId: visit.staffId, startMinute: visit.start, endMinute: visit.end },
  });

  return count === 1;
}

async function serviceExists(source: Source, salonId: string, id: string): Promise<boolean> {
  return (await source.service.count({ where: { id, salonId } })) > 0;
}

type Edit = { salonId: string; date: IsoDate; change: Change };

async function plan(source: Source, { salonId, date, change }: Edit) {
  const day = change.kind === "add" ? change.visit.date : date;
  const salonPlan = await loadPlan(salonId, source);
  const visits = await loadVisits({ salonId, ...weekOf(day) }, source);

  return planChange(salonPlan, visits, change);
}

async function cancel(edit: Edit, id: string): Promise<string | null> {
  const planned = await plan(db, edit);

  if (!planned.ok) return planned.problem;

  const result = await cancelVisit({
    visit: { id, staff: { salonId: edit.salonId } },
    refund: true,
    by: "salon",
  });

  return result === "notRefunded" ? NOT_REFUNDED : null;
}

type Placed = { problem: string | null; restored: boolean };

function refuse(problem: string): Placed {
  return { problem, restored: false };
}

async function place(source: Source, edit: Edit, id: string): Promise<Placed> {
  const { salonId, change } = edit;
  const planned = await plan(source, edit);

  if (!planned.ok) return refuse(planned.problem);

  const visit = planned.visits.find((candidate) => candidate.id === id);

  if (!visit) return refuse(SLOT_TAKEN);

  const isNew = change.kind === "add";

  if (isNew && !(await serviceExists(source, salonId, visit.serviceId))) return refuse(SERVICE_GONE);
  if (await isHeldByClient(source, visit)) return refuse(HELD_BY_CLIENT);

  const restored = isNew && (await restoreVisit(source, salonId, visit));
  const saved = restored || (await (isNew ? addVisit : moveVisit)(source, visit));

  return saved ? { problem: null, restored } : refuse(SLOT_TAKEN);
}

async function save(edit: Edit): Promise<string | null> {
  const { salonId, change } = edit;

  if (change.kind === "cancel") return cancel(edit, change.id);

  const id = change.kind === "add" ? change.visit.id : change.id;

  await removeExpiredHolds();

  try {
    const { problem, restored } = await whileBooking(salonId, (transaction) =>
      place(transaction, edit, id),
    );

    if (restored) tellClient(id, "booked");
    if (!problem) tellWaitingLater(salonId);

    return problem;
  } catch (error) {
    if (lostRace(error)) return SLOT_TAKEN;

    throw error;
  }
}

export async function describeSaved(
  salonId: string,
  date: IsoDate,
  problem: string | null,
): Promise<SavedChange> {
  const [visits, plan] = await Promise.all([
    loadVisits({ salonId, ...weekOf(date) }),
    loadPlan(salonId),
  ]);

  return { problem, visits, plan };
}

export async function changeVisits(
  salonId: string,
  date: IsoDate,
  change: Change,
): Promise<SavedChange> {
  return describeSaved(salonId, date, await save({ salonId, date, change }));
}
