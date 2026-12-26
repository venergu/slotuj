import type { StaffId } from "@/data/salon";
import {
  bookingDays,
  buildOffer,
  findBookableStaff,
  HOLD_MINUTES,
  toReservation,
  type Availability,
  type Reservation,
  type SlotRequest,
  type StaffTime,
} from "@/features/booking/availability";
import { normalizeEmail, type BookedBy } from "@/features/booking/contact";
import type { Visit } from "@/features/calendar/visit";
import { toStars, type AnsweredOpinion } from "@/features/reviews/review";
import type { SalonInfo } from "@/features/salon/plan";
import type { Prisma } from "@/generated/prisma/client";
import { clock } from "@/lib/clock";
import { toDate, toIsoDate, type IsoDate } from "@/lib/dates";
import { db, type Source } from "./db";
import { findSalon, toSalonInfo } from "./salon";
import { whileBooking } from "./salon-lock";
import { takesTooMuch } from "./visitor";

const BY_TIME: Prisma.VisitOrderByWithRelationInput[] = [{ date: "asc" }, { startMinute: "asc" }];

export const BOOKED = { heldUntil: null, cancelledAt: null } as const;

export type HoldResult =
  | { kind: "held"; visitId: string; reservation: Reservation }
  | { kind: "taken"; availability: Availability }
  | { kind: "tooMany" };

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

type VisitRow = Prisma.VisitGetPayload<object>;
type VisitWithoutContact = Omit<Visit, "client" | "email">;

function withoutContact(row: VisitRow): VisitWithoutContact {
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
    depositPaid: row.depositPaid,
    paidByCard: row.depositPaid && row.paymentId !== null,
    finished: row.finishedAt !== null,
  };
}

function toVisit(row: VisitRow): Visit {
  return {
    ...withoutContact(row),
    client: row.clientName ?? "Klient bez nazwiska",
    email: row.clientEmail,
  };
}

export async function loadVisits(filter: VisitFilter, source: Source = db): Promise<Visit[]> {
  const rows = await source.visit.findMany({
    where: { ...BOOKED, ...toCondition(filter) },
    orderBy: BY_TIME,
  });

  return rows.map(toVisit);
}

export type ClientVisit = VisitWithoutContact & {
  salon: SalonInfo;
  staffName: string;
  cancelled: boolean;
  refunded: boolean;
  review: AnsweredOpinion | null;
  repeatable: boolean;
};

function toOpinion(
  row: { stars: number; text: string; reply: string } | null,
): AnsweredOpinion | null {
  const stars = toStars(row?.stars);

  return row && stars ? { stars, text: row.text, reply: row.reply } : null;
}

export async function loadClientVisits(clientId: string): Promise<ClientVisit[]> {
  const rows = await db.visit.findMany({
    where: { heldUntil: null, clientId },
    orderBy: BY_TIME,
    include: { staff: { include: { salon: true } }, service: true, review: true },
  });

  return rows.map((row) => ({
    ...withoutContact(row),
    salon: toSalonInfo(row.staff.salon),
    staffName: row.staff.name,
    cancelled: row.cancelledAt !== null,
    refunded: row.refundedAt !== null,
    review: toOpinion(row.review),
    repeatable:
      row.service.online && !row.service.archivedAt && row.staff.salon.publishedAt !== null,
  }));
}

type Reading = { exceptId?: string; source?: Source };

export async function loadBusyTimes(
  salonId?: string,
  { exceptId, source = db }: Reading = {},
): Promise<StaffTime[]> {
  const rows = await source.visit.findMany({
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
  { exceptId, source = db }: Reading = {},
): Promise<Availability | null> {
  const found = await findSalon(salonId, source);
  const isMoving = exceptId !== undefined;

  if (!found || (!found.published && !isMoving)) return null;

  const busy = await loadBusyTimes(salonId, { exceptId, source });

  return { offer: buildOffer(found.salon, found.plan, clock()), busy };
}

export async function loadAvailability(
  salonId: string,
  source: Source = db,
): Promise<Availability> {
  const availability = await findAvailability(salonId, { source });

  if (!availability) throw new Error("This salon does not take bookings.");

  return availability;
}

export async function removeExpiredHolds(): Promise<void> {
  await db.visit.deleteMany({ where: { heldUntil: { lte: new Date() } } });
}

async function tryHold(
  source: Prisma.TransactionClient,
  request: SlotRequest,
  visitor: string | null,
): Promise<HoldResult | null> {
  if (visitor && (await takesTooMuch(source, visitor))) return { kind: "tooMany" };

  const { salonId, serviceId, staffChoice, slot } = request;
  const availability = await loadAvailability(salonId, source);
  const service = availability.offer.services.find(({ id }) => id === serviceId);
  const staffId = service && findBookableStaff(slot, { ...availability, service, staffChoice });

  if (!staffId) return { kind: "taken", availability };

  const [saved] = await source.visit.createManyAndReturn({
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
        visitor,
      },
    ],
    select: { id: true },
    skipDuplicates: true,
  });

  if (!saved) return null;

  const reservation = toReservation(availability.offer, { service, staffId, slot });

  return { kind: "held", visitId: saved.id, reservation };
}

export async function holdSlot(
  request: SlotRequest,
  visitor: string | null = null,
): Promise<HoldResult> {
  await removeExpiredHolds();

  const result = await whileBooking(request.salonId, (transaction) =>
    tryHold(transaction, request, visitor),
  );

  return result ?? holdSlot(request, visitor);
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
