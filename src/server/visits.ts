import type { StaffId } from "@/data/salon";
import {
  buildOffer,
  findFreeStaff,
  HOLD_MINUTES,
  type Availability,
  type Reservation,
  type SlotRequest,
  type StaffTime,
} from "@/features/booking/availability";
import type { BookedBy } from "@/features/booking/contact";
import type { Visit } from "@/features/calendar/visit";
import { toDate, toIsoDate, type IsoDate } from "@/lib/dates";
import { db } from "./db";
import { loadPlan } from "./salon";

export type HoldResult =
  | { kind: "held"; visitId: string; reservation: Reservation }
  | { kind: "taken"; availability: Availability };

type VisitFilter = { date: IsoDate; staffId: StaffId } | { clientId: string };

function toCondition(filter: VisitFilter) {
  return "date" in filter ? { ...filter, date: toDate(filter.date) } : filter;
}

export async function loadVisits(filter?: VisitFilter): Promise<Visit[]> {
  const rows = await db.visit.findMany({
    where: { heldUntil: null, ...(filter && toCondition(filter)) },
    orderBy: [{ date: "asc" }, { startMinute: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    date: toIsoDate(row.date),
    staffId: row.staffId,
    start: row.startMinute,
    end: row.endMinute,
    pauseAfter: row.pauseAfter,
    serviceId: row.serviceId,
    serviceName: row.serviceName,
    price: row.price,
    deposit: row.deposit,
    client: row.clientName ?? "Klient bez nazwiska",
    email: row.clientEmail,
    depositPaid: row.depositPaid,
    finished: row.finishedAt !== null,
  }));
}

export async function loadBusyTimes(): Promise<StaffTime[]> {
  const rows = await db.visit.findMany({
    where: { OR: [{ heldUntil: null }, { heldUntil: { gt: new Date() } }] },
    select: { staffId: true, date: true, startMinute: true, endMinute: true, pauseAfter: true },
  });

  return rows.map(({ staffId, date, startMinute, endMinute, pauseAfter }) => ({
    staffId,
    date: toIsoDate(date),
    start: startMinute,
    end: endMinute + pauseAfter,
  }));
}

export async function loadAvailability(): Promise<Availability> {
  const [plan, busy] = await Promise.all([loadPlan(), loadBusyTimes()]);

  return { offer: buildOffer(plan), busy };
}

export async function holdSlot(request: SlotRequest): Promise<HoldResult> {
  const { serviceId, staffChoice, slot } = request;

  await db.visit.deleteMany({ where: { heldUntil: { lte: new Date() } } });

  const availability = await loadAvailability();
  const service = availability.offer.services.find(({ id }) => id === serviceId);
  const staffId = service && findFreeStaff(slot, { ...availability, service, staffChoice });

  if (!staffId) return { kind: "taken", availability };

  const [saved] = await db.visit.createManyAndReturn({
    data: [
      {
        date: toDate(slot.date),
        staffId,
        serviceId,
        serviceName: service.name,
        price: service.price,
        deposit: service.deposit,
        pauseAfter: service.pauseAfter,
        startMinute: slot.start,
        endMinute: slot.start + service.minutes,
        heldUntil: new Date(Date.now() + HOLD_MINUTES * 60_000),
      },
    ],
    select: { id: true },
    skipDuplicates: true,
  });

  if (!saved) return holdSlot(request);

  return { kind: "held", visitId: saved.id, reservation: { service, staffId, slot } };
}

export async function confirmHold(
  visitId: string,
  { name, email, accountId }: BookedBy,
): Promise<boolean> {
  const hold = { id: visitId, heldUntil: { not: null } };
  const held = await db.visit.findFirst({ where: hold, select: { deposit: true } });

  if (!held) return false;

  const { count } = await db.visit.updateMany({
    where: hold,
    data: {
      clientName: name.trim(),
      clientEmail: email.trim(),
      clientId: accountId,
      depositPaid: held.deposit > 0,
      heldUntil: null,
    },
  });

  return count === 1;
}

export async function releaseHold(visitId: string): Promise<void> {
  await db.visit.deleteMany({ where: { id: visitId, heldUntil: { not: null } } });
}

export async function finishVisit(visitId: string, staffId: StaffId): Promise<boolean> {
  const { count } = await db.visit.updateMany({
    where: { id: visitId, staffId, heldUntil: null, finishedAt: null },
    data: { finishedAt: new Date() },
  });

  return count === 1;
}
