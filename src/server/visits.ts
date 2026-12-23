import type { StaffId } from "@/data/salon";
import {
  findFreeStaff,
  HOLD_MINUTES,
  toBusyTime,
  type BusyTime,
  type Reservation,
  type SlotRequest,
} from "@/features/booking/availability";
import type { Contact } from "@/features/booking/contact";
import type { Visit } from "@/features/calendar/visit";
import { toDate, toIsoDate, type IsoDate } from "@/lib/dates";
import { db } from "./db";

export type HoldResult =
  | { kind: "held"; visitId: string; reservation: Reservation }
  | { kind: "taken"; busy: readonly BusyTime[] };

type VisitFilter = { date: IsoDate; staffId: StaffId };

export async function loadVisits(filter?: VisitFilter): Promise<Visit[]> {
  const rows = await db.visit.findMany({
    where: {
      heldUntil: null,
      ...(filter && { date: toDate(filter.date), staffId: filter.staffId }),
    },
    orderBy: [{ date: "asc" }, { startMinute: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    date: toIsoDate(row.date),
    staffId: row.staffId,
    serviceId: row.serviceId,
    start: row.startMinute,
    client: row.clientName ?? "Klient bez nazwiska",
    email: row.clientEmail,
    depositPaid: row.depositPaid,
    finished: row.finishedAt !== null,
  }));
}

export async function loadBusyTimes(): Promise<BusyTime[]> {
  const rows = await db.visit.findMany({
    where: { OR: [{ heldUntil: null }, { heldUntil: { gt: new Date() } }] },
    select: { staffId: true, date: true, startMinute: true, endMinute: true },
  });

  return rows.map(({ staffId, date, startMinute, endMinute }) => ({
    staffId,
    date: toIsoDate(date),
    start: startMinute,
    end: endMinute,
  }));
}

export async function holdSlot(request: SlotRequest): Promise<HoldResult> {
  const { serviceId, slot } = request;

  await db.visit.deleteMany({ where: { heldUntil: { lte: new Date() } } });

  const busy = await loadBusyTimes();
  const staffId = findFreeStaff(slot, { ...request, busy });

  if (!staffId) return { kind: "taken", busy };

  const reservation: Reservation = { serviceId, staffId, slot };
  const { start, end } = toBusyTime(reservation);

  const [saved] = await db.visit.createManyAndReturn({
    data: [
      {
        date: toDate(slot.date),
        staffId,
        serviceId,
        startMinute: start,
        endMinute: end,
        heldUntil: new Date(Date.now() + HOLD_MINUTES * 60_000),
      },
    ],
    select: { id: true },
    skipDuplicates: true,
  });

  return saved ? { kind: "held", visitId: saved.id, reservation } : holdSlot(request);
}

export async function confirmHold(visitId: string, { name, email }: Contact): Promise<boolean> {
  const { count } = await db.visit.updateMany({
    where: { id: visitId, heldUntil: { not: null } },
    data: {
      clientName: name.trim(),
      clientEmail: email.trim(),
      depositPaid: true,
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
