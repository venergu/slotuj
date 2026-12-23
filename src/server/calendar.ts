import { planChange, type Change } from "@/features/calendar/changes";
import { visitRange } from "@/features/calendar/planner";
import type { Visit } from "@/features/calendar/visit";
import { Prisma } from "@/generated/prisma/client";
import { toDate } from "@/lib/dates";
import { db } from "./db";
import { loadVisits } from "./visits";

export type SavedChange = { problem: string | null; visits: readonly Visit[] };

const EXCLUSION_VIOLATION = "23P01";
const DEADLOCK_CODE = "P2034";
const SLOT_TAKEN = "Ktoś właśnie zajął ten termin. Wybierz inny.";

function lostRace(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;

  return error.code === DEADLOCK_CODE || error.message.includes(EXCLUSION_VIOLATION);
}

async function isHeldByClient(visit: Visit): Promise<boolean> {
  const { start, end } = visitRange(visit);

  const holds = await db.visit.count({
    where: {
      date: toDate(visit.date),
      staffId: visit.staffId,
      startMinute: { lt: end },
      endMinute: { gt: start },
      heldUntil: { gt: new Date() },
    },
  });

  return holds > 0;
}

async function addVisit(visit: Visit): Promise<boolean> {
  const { start, end } = visitRange(visit);

  const { count } = await db.visit.createMany({
    data: {
      id: visit.id,
      date: toDate(visit.date),
      staffId: visit.staffId,
      serviceId: visit.serviceId,
      startMinute: start,
      endMinute: end,
      clientName: visit.client.trim(),
      clientEmail: visit.email,
      depositPaid: visit.depositPaid,
    },
    skipDuplicates: true,
  });

  return count === 1;
}

async function moveVisit(visit: Visit): Promise<boolean> {
  const { start, end } = visitRange(visit);

  try {
    const { count } = await db.visit.updateMany({
      where: { id: visit.id, heldUntil: null, finishedAt: null },
      data: { staffId: visit.staffId, startMinute: start, endMinute: end },
    });

    return count === 1;
  } catch (error) {
    if (lostRace(error)) return false;

    throw error;
  }
}

async function save(change: Change, visits: readonly Visit[]): Promise<string | null> {
  const planned = planChange(visits, change);

  if (!planned.ok) return planned.problem;

  if (change.kind === "cancel") {
    await db.visit.deleteMany({ where: { id: change.id, heldUntil: null, finishedAt: null } });
    return null;
  }

  const changedId = change.kind === "add" ? change.visit.id : change.id;
  const visit = planned.visits.find(({ id }) => id === changedId);

  if (!visit) return SLOT_TAKEN;

  await db.visit.deleteMany({ where: { heldUntil: { lte: new Date() } } });

  if (await isHeldByClient(visit)) return "Klient właśnie rezerwuje ten termin przez internet.";

  const saved = change.kind === "add" ? await addVisit(visit) : await moveVisit(visit);

  return saved ? null : SLOT_TAKEN;
}

export async function changeVisits(change: Change): Promise<SavedChange> {
  const problem = await save(change, await loadVisits());

  return { problem, visits: await loadVisits() };
}
