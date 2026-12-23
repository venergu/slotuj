import {
  BREAKS,
  NOW,
  OPENING,
  SERVICES,
  shiftOn,
  STAFF_IDS,
  TODAY,
  type ServiceId,
  type StaffId,
} from "@/data/salon";
import type { IsoDate } from "@/lib/dates";
import { freeStarts } from "@/lib/free-starts";
import { overlaps, type TimeRange } from "@/lib/time";

export type StaffChoice = StaffId | "any";
export type Slot = { date: IsoDate; start: number };
export type Reservation = { serviceId: ServiceId; staffId: StaffId; slot: Slot };
export type BusyTime = TimeRange & { staffId: StaffId; date: IsoDate };
export type SlotRequest = { serviceId: ServiceId; staffChoice: StaffChoice; slot: Slot };

type Query = {
  serviceId: ServiceId;
  staffChoice: StaffChoice;
  busy: readonly BusyTime[];
};

export const HOLD_MINUTES = 10;

export const BOOKING_DAYS: readonly IsoDate[] = [
  "2027-01-13",
  "2027-01-14",
  "2027-01-15",
  "2027-01-16",
  "2027-01-18",
  "2027-01-19",
];

const SHORTEST_STEP = 45;
const MINUTES_IN_DAY = 1440;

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

export function toBusyTime({ serviceId, staffId, slot }: Reservation): BusyTime {
  const { date, start } = slot;

  return { staffId, date, start, end: start + SERVICES[serviceId].minutes };
}

function isStaffFree(staffId: StaffId, slot: Slot, { serviceId, busy }: Query): boolean {
  const visit = toBusyTime({ serviceId, staffId, slot });
  const shift = shiftOn(staffId, slot.date);

  if (!shift || visit.start < shift.start || visit.end > shift.end) return false;
  if (slot.date === TODAY && slot.start <= NOW) return false;
  if (overlaps(visit, BREAKS[staffId])) return false;

  return !busy.some(
    (taken) => taken.staffId === staffId && taken.date === slot.date && overlaps(visit, taken),
  );
}

export function findFreeStaff(slot: Slot, query: Query): StaffId | null {
  const candidates = query.staffChoice === "any" ? STAFF_IDS : [query.staffChoice];

  return candidates.find((staffId) => isStaffFree(staffId, slot, query)) ?? null;
}

export function nearestFreeSlots(target: Slot, query: Query, limit: number): Slot[] {
  const targetDay = BOOKING_DAYS.indexOf(target.date);

  return BOOKING_DAYS.flatMap((date, dayIndex) =>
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
