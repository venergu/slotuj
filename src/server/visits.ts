import type { StaffId } from "@/data/salon";
import {
  bookingDays,
  buildOffer,
  findFreeStaff,
  HOLD_MINUTES,
  toReservation,
  type Availability,
  type Reservation,
  type SlotRequest,
  type StaffTime,
} from "@/features/booking/availability";
import { normalizeEmail, type BookedBy } from "@/features/booking/contact";
import type { Visit } from "@/features/calendar/visit";
import type { SalonInfo } from "@/features/salon/plan";
import type { Prisma } from "@/generated/prisma/client";
import { clock } from "@/lib/clock";
import { toDate, toIsoDate, type IsoDate } from "@/lib/dates";
import { db } from "./db";
import { findSalon, toSalonInfo } from "./salon";

const BY_TIME: Prisma.VisitOrderByWithRelationInput[] = [{ date: "asc" }, { startMinute: "asc" }];

export const BOOKED = { heldUntil: null, cancelledAt: null } as const;

export type HoldResult =
  | { kind: "held"; visitId: string; reservation: Reservation }
  | { kind: "taken"; availability: Availability };

type VisitFilter =
  | { salonId: string; from?: IsoDate; before?: IsoDate }
  | { date: IsoDate; staffId: StaffId };

function toCondition(filter: VisitFilter): Prisma.VisitWhereInput {
  if ("salonId" in filter) {
    const { salonId, from, before } = filter;

    return {
      staff: { salonId },
      date: { gte: from && toDate(from), lt: before && toDate(before) },
    };
  }

  return { staffId: filter.staffId, date: toDate(filter.date) };
}

function toVisit(row: Prisma.VisitGetPayload<object>): Visit {
  return {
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
    paidByCard: row.depositPaid && row.paymentId !== null,
    finished: row.finishedAt !== null,
  };
}

export async function loadVisits(filter: VisitFilter): Promise<Visit[]> {
  const rows = await db.visit.findMany({
    where: { ...BOOKED, ...toCondition(filter) },
    orderBy: BY_TIME,
  });

  return rows.map(toVisit);
}

export type ClientVisit = Visit & {
  salon: SalonInfo;
  staffName: string;
  cancelled: boolean;
  refunded: boolean;
};

export async function loadClientVisits(clientId: string): Promise<ClientVisit[]> {
  const rows = await db.visit.findMany({
    where: { heldUntil: null, clientId },
    orderBy: BY_TIME,
    include: { staff: { include: { salon: true } } },
  });

  return rows.map((row) => ({
    ...toVisit(row),
    salon: toSalonInfo(row.staff.salon),
    staffName: row.staff.name,
    cancelled: row.cancelledAt !== null,
    refunded: row.refundedAt !== null,
  }));
}

export async function loadBusyTimes(salonId?: string, exceptId?: string): Promise<StaffTime[]> {
  const rows = await db.visit.findMany({
    where: {
      id: { not: exceptId },
      cancelledAt: null,
      staff: { salonId },
      date: { in: bookingDays(clock().date).map(toDate) },
      OR: [{ heldUntil: null }, { heldUntil: { gt: new Date() } }],
    },
    select: { staffId: true, date: true, startMinute: true, endMinute: true, pauseAfter: true },
  });

  return rows.map(({ staffId, date, startMinute, endMinute, pauseAfter }) => ({
    staffId,
    date: toIsoDate(date),
    start: startMinute,
    end: endMinute + pauseAfter,
  }));
}

export async function findAvailability(
  salonId: string,
  exceptId?: string,
): Promise<Availability | null> {
  const [found, busy] = await Promise.all([
    findSalon(salonId),
    loadBusyTimes(salonId, exceptId),
  ]);

  const isMoving = exceptId !== undefined;

  if (!found || (!found.published && !isMoving)) return null;

  return { offer: buildOffer(found.salon, found.plan, clock()), busy };
}

export async function loadAvailability(salonId: string): Promise<Availability> {
  const availability = await findAvailability(salonId);

  if (!availability) throw new Error("This salon does not take bookings.");

  return availability;
}

export async function holdSlot(request: SlotRequest): Promise<HoldResult> {
  const { salonId, serviceId, staffChoice, slot } = request;

  await db.visit.deleteMany({ where: { heldUntil: { lte: new Date() } } });

  const availability = await loadAvailability(salonId);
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

  const reservation = toReservation(availability.offer, { service, staffId, slot });

  return { kind: "held", visitId: saved.id, reservation };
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
      clientEmail: normalizeEmail(email),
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
    where: { id: visitId, staffId, ...BOOKED, finishedAt: null },
    data: { finishedAt: new Date() },
  });

  return count === 1;
}
