import {
  findFreeStaff,
  slotStarts,
  type Availability,
  type Slot,
  type StaffChoice,
} from "@/features/booking/availability";
import { isDayAhead, isUpcoming } from "@/features/booking/change-rules";
import type { Service } from "@/features/salon/plan";
import { clock } from "@/lib/clock";
import { toDate, toIsoDate } from "@/lib/dates";
import { cancelVisit } from "./cancelling";
import { lostRace } from "./calendar";
import { db, type Source } from "./db";
import { whileBooking } from "./salon-lock";
import { tellClient } from "./visit-emails";
import { BOOKED, findAvailability, removeExpiredHolds } from "./visits";
import { updateWaitsAfter } from "./waitlist";

const GONE = "Tej wizyty nie można już zmienić.";
const TOO_LATE = "Do wizyty zostało mniej niż 24 godziny. Terminu nie da się już przełożyć.";
const TAKEN = "Ktoś właśnie zajął ten termin. Wybierz inny.";
const NOT_REFUNDED = "Nie udało się zwrócić zaliczki, więc wizyta zostaje. Spróbuj za chwilę.";

export type MovableVisit = {
  id: string;
  service: Service;
  staffId: string;
  slot: Slot;
  availability: Availability;
};

async function findOwn(clientId: string, id: string, source: Source = db) {
  return source.visit.findFirst({
    where: { id, clientId, ...BOOKED, finishedAt: null },
    include: { staff: true, service: true },
  });
}

export async function cancelOwnVisit(clientId: string, id: string): Promise<string | null> {
  const visit = await findOwn(clientId, id);
  const slot = visit && { date: toIsoDate(visit.date), start: visit.startMinute };

  if (!slot || !isUpcoming(slot, clock())) return GONE;

  const result = await cancelVisit({
    visit: { id, clientId },
    refund: isDayAhead(slot, clock()),
    by: "client",
  });

  if (result === "notRefunded") return NOT_REFUNDED;

  return result === "gone" ? GONE : null;
}

export async function findMovable(
  clientId: string,
  id: string,
  source: Source = db,
): Promise<MovableVisit | null> {
  const visit = await findOwn(clientId, id, source);

  if (!visit) return null;

  const slot = { date: toIsoDate(visit.date), start: visit.startMinute };
  const availability =
    isDayAhead(slot, clock()) && (await findAvailability(visit.staff.salonId, { exceptId: id, source }));

  if (!availability) return null;

  const { serviceId, staffId, service, price, deposit, pauseAfter } = visit;

  return {
    id,
    staffId,
    slot,
    availability,
    service: {
      id: serviceId,
      name: visit.serviceName,
      minutes: visit.endMinute - visit.startMinute,
      price,
      deposit,
      pauseAfter,
      staff: service.archivedAt ? [staffId] : service.staff,
      online: true,
    },
  };
}

type Move = { id: string; staffChoice: StaffChoice; slot: Slot };

async function saveMove(
  source: Source,
  clientId: string,
  { id, staffChoice, slot }: Move,
): Promise<string | null> {
  const movable = await findMovable(clientId, id, source);

  if (!movable) return (await findOwn(clientId, id, source)) ? TOO_LATE : GONE;

  const { availability, service } = movable;
  const isOffered = slotStarts(availability.offer, service).includes(slot.start);
  const staffId = isOffered && findFreeStaff(slot, { ...availability, service, staffChoice });

  if (!staffId) return TAKEN;

  const { count } = await source.visit.updateMany({
    where: { id, clientId, ...BOOKED, finishedAt: null },
    data: {
      staffId,
      date: toDate(slot.date),
      startMinute: slot.start,
      endMinute: slot.start + service.minutes,
      remindedAt: null,
    },
  });

  return count === 1 ? null : GONE;
}

export async function moveOwnVisit(clientId: string, move: Move): Promise<string | null> {
  const visit = await findOwn(clientId, move.id);

  if (!visit) return GONE;

  await removeExpiredHolds();

  try {
    const problem = await whileBooking(visit.staff.salonId, (transaction) =>
      saveMove(transaction, clientId, move),
    );

    if (!problem) {
      tellClient(move.id, "moved");
      await updateWaitsAfter(move.id);
    }

    return problem;
  } catch (error) {
    if (lostRace(error)) return TAKEN;

    throw error;
  }
}
