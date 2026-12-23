import {
  NOW,
  OPENING,
  SERVICES,
  STAFF_IDS,
  TODAY,
  type ServiceId,
  type StaffId,
} from "@/data/salon";
import type { IsoDate } from "@/lib/dates";
import { freeStarts } from "@/lib/free-starts";
import { seededRandom } from "@/lib/seeded-random";
import { overlaps, type TimeRange } from "@/lib/time";

export type StaffChoice = StaffId | "any";
export type Slot = { date: IsoDate; start: number };
export type Reservation = { serviceId: ServiceId; staffId: StaffId; slot: Slot };

type BookingDay = { date: IsoDate; closes: number };

type Query = {
  serviceId: ServiceId;
  staffChoice: StaffChoice;
  taken: readonly Reservation[];
};

export const BOOKING_DAYS: readonly BookingDay[] = [
  { date: "2027-01-13", closes: 1140 },
  { date: "2027-01-14", closes: 1140 },
  { date: "2027-01-15", closes: 1140 },
  { date: "2027-01-16", closes: 900 },
  { date: "2027-01-18", closes: 1140 },
  { date: "2027-01-19", closes: 1140 },
];

const SHORTEST_STEP = 45;
const MINUTES_IN_DAY = 1440;

const DAYS_OFF: Partial<Record<StaffId, IsoDate>> = {
  marta: "2027-01-14",
  igor: "2027-01-16",
};

const ALWAYS_OPEN_IN_DEMO: readonly Slot[] = [
  { date: "2027-01-14", start: 870 },
  { date: "2027-01-14", start: 960 },
];

export function isSameSlot(a: Slot, b: Slot): boolean {
  return a.date === b.date && a.start === b.start;
}

export function slotStarts(serviceId: ServiceId): number[] {
  const { minutes } = SERVICES[serviceId];

  return freeStarts({
    shift: OPENING,
    busy: [],
    minutes,
    step: Math.max(SHORTEST_STEP, minutes),
  });
}

function visitRange({ start }: Slot, serviceId: ServiceId): TimeRange {
  return { start, end: start + SERVICES[serviceId].minutes };
}

function isTaken(staffId: StaffId, slot: Slot, { serviceId, taken }: Query): boolean {
  return taken.some(
    (reservation) =>
      reservation.staffId === staffId &&
      reservation.slot.date === slot.date &&
      overlaps(visitRange(slot, serviceId), visitRange(reservation.slot, reservation.serviceId)),
  );
}

function isOpenInDemo(staffId: StaffId, slot: Slot): boolean {
  if (staffId === "kuba" && ALWAYS_OPEN_IN_DEMO.some((open) => isSameSlot(open, slot))) {
    return true;
  }

  const staffNumber = STAFF_IDS.indexOf(staffId) + 1;
  const dayNumber = BOOKING_DAYS.findIndex((day) => day.date === slot.date);

  return seededRandom(staffNumber * 971 + dayNumber * 311 + slot.start) > 0.6;
}

function isStaffFree(staffId: StaffId, slot: Slot, query: Query): boolean {
  const { minutes } = SERVICES[query.serviceId];
  const day = BOOKING_DAYS.find(({ date }) => date === slot.date);

  if (!day || slot.start + minutes > day.closes) return false;
  if (slot.date === TODAY && slot.start <= NOW) return false;
  if (DAYS_OFF[staffId] === slot.date) return false;
  if (isTaken(staffId, slot, query)) return false;

  return isOpenInDemo(staffId, slot);
}

export function findFreeStaff(slot: Slot, query: Query): StaffId | null {
  const candidates = query.staffChoice === "any" ? STAFF_IDS : [query.staffChoice];

  return candidates.find((staffId) => isStaffFree(staffId, slot, query)) ?? null;
}

export function nearestFreeSlots(target: Slot, query: Query, limit: number): Slot[] {
  const targetDay = BOOKING_DAYS.findIndex(({ date }) => date === target.date);

  return BOOKING_DAYS.flatMap(({ date }, dayIndex) =>
    slotStarts(query.serviceId)
      .map((start) => ({ date, start }))
      .filter((slot) => findFreeStaff(slot, query))
      .map((slot) => ({
        slot,
        distance:
          Math.abs(dayIndex - targetDay) * MINUTES_IN_DAY + Math.abs(slot.start - target.start),
      })),
  )
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit)
    .map(({ slot }) => slot);
}
