import { planChange, type Change } from "@/features/calendar/changes";
import { blockedRange } from "@/features/calendar/planner";
import type { Visit } from "@/features/calendar/visit";
import type { SalonPlan } from "@/features/salon/plan";
import { Prisma } from "@/generated/prisma/client";
import { toDate, weekOf, type IsoDate } from "@/lib/dates";
import { overlaps } from "@/lib/time";
import { cancelVisit } from "./cancelling";
import { db } from "./db";
import { loadPlan } from "./salon";
import { tellClient } from "./visit-emails";
import { BOOKED, loadVisits } from "./visits";

export type SavedChange = {
  problem: string | null;
  visits: readonly Visit[];
  plan: SalonPlan;
};

const EXCLUSION_VIOLATION = "23P01";
const DEADLOCK_CODE = "P2034";
const SERVICE_GONE = "Tej usługi już nie ma w cenniku.";
const NOT_REFUNDED = "Nie udało się zwrócić zaliczki, więc wizyta zostaje. Spróbuj za chwilę.";
const SLOT_TAKEN = "Ktoś właśnie zajął ten termin. Wybierz inny.";

export function lostRace(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;

  return error.code === DEADLOCK_CODE || error.message.includes(EXCLUSION_VIOLATION);
}

async function isHeldByClient(visit: Visit): Promise<boolean> {
  const holds = await db.visit.findMany({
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

async function restoreVisit(salonId: string, visit: Visit): Promise<boolean> {
  const { count } = await db.visit.updateMany({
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

  if (count === 1) tellClient(visit.id, "booked");

  return count === 1;
}

async function addVisit(salonId: string, visit: Visit): Promise<boolean> {
  try {
    if (await restoreVisit(salonId, visit)) return true;
  } catch (error) {
    if (lostRace(error)) return false;

    throw error;
  }

  const { count } = await db.visit.createMany({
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

async function moveVisit(visit: Visit): Promise<boolean> {
  try {
    const { count } = await db.visit.updateMany({
      where: { id: visit.id, ...BOOKED, finishedAt: null },
      data: { staffId: visit.staffId, startMinute: visit.start, endMinute: visit.end },
    });

    return count === 1;
  } catch (error) {
    if (lostRace(error)) return false;

    throw error;
  }
}

async function serviceExists(salonId: string, id: string): Promise<boolean> {
  return (await db.service.count({ where: { id, salonId } })) > 0;
}

async function save(salonId: string, date: IsoDate, change: Change): Promise<string | null> {
  const day = change.kind === "add" ? change.visit.date : date;
  const [plan, visits] = await Promise.all([
    loadPlan(salonId),
    loadVisits({ salonId, ...weekOf(day) }),
  ]);
  const planned = planChange(plan, visits, change);

  if (!planned.ok) return planned.problem;

  if (change.kind === "cancel") {
    const result = await cancelVisit({
      visit: { id: change.id, staff: { salonId } },
      refund: true,
      by: "salon",
    });

    return result === "notRefunded" ? NOT_REFUNDED : null;
  }

  const changedId = change.kind === "add" ? change.visit.id : change.id;
  const visit = planned.visits.find(({ id }) => id === changedId);

  if (!visit) return SLOT_TAKEN;

  if (change.kind === "add" && !(await serviceExists(salonId, visit.serviceId))) return SERVICE_GONE;

  await db.visit.deleteMany({ where: { heldUntil: { lte: new Date() } } });

  if (await isHeldByClient(visit)) return "Klient właśnie rezerwuje ten termin przez internet.";

  const saved = change.kind === "add" ? await addVisit(salonId, visit) : await moveVisit(visit);

  return saved ? null : SLOT_TAKEN;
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
  return describeSaved(salonId, date, await save(salonId, date, change));
}
