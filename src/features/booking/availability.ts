import { BREAKS, NOW, STAFF_IDS, TODAY, type StaffId } from "@/data/salon";
import type { IsoDate } from "@/lib/dates";
import { freeStarts } from "@/lib/free-starts";
import { overlaps, type TimeRange } from "@/lib/time";
import { dayFrame, shiftOn, type SalonPlan, type Service } from "../salon/plan";

export type StaffChoice = StaffId | "any";
export type Slot = { date: IsoDate; start: number };
export type StaffTime = TimeRange & { staffId: StaffId; date: IsoDate };
export type Reservation = { service: Service; staffId: StaffId; slot: Slot };
export type SlotRequest = { serviceId: string; staffChoice: StaffChoice; slot: Slot };

export type Offer = {
  services: readonly Service[];
  frame: TimeRange;
  working: readonly StaffTime[];
};

export type Availability = { offer: Offer; busy: readonly StaffTime[] };

type Query = Availability & {
  service: Service;
  staffChoice: StaffChoice;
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

export function buildOffer(plan: SalonPlan): Offer {
  const working = BOOKING_DAYS.flatMap((date) =>
    STAFF_IDS.flatMap((staffId): StaffTime[] => {
      const shift = shiftOn(plan, staffId, date);

      return shift ? [{ staffId, date, ...shift }] : [];
    }),
  );

  return {
    services: plan.services.filter(({ online }) => online),
    frame: dayFrame(plan),
    working,
  };
}

export function isSameSlot(a: Slot, b: Slot): boolean {
  return a.date === b.date && a.start === b.start;
}

export function slotStarts({ frame }: Offer, { minutes }: Service): number[] {
  return freeStarts({
    shift: frame,
    busy: [],
    minutes,
    step: Math.max(SHORTEST_STEP, minutes),
  });
}

export function toBusyTime({ service, staffId, slot }: Reservation): StaffTime {
  const { date, start } = slot;

  return { staffId, date, start, end: start + service.minutes + service.pauseAfter };
}

function isStaffFree(staffId: StaffId, slot: Slot, { offer, service, busy }: Query): boolean {
  const { date, start } = slot;
  const visit = { start, end: start + service.minutes };
  const blocked = toBusyTime({ service, staffId, slot });
  const isTheirs = (time: StaffTime) => time.staffId === staffId && time.date === date;
  const working = offer.working.find(isTheirs);

  if (!working || visit.start < working.start || visit.end > working.end) return false;
  if (!service.staff.includes(staffId)) return false;
  if (date === TODAY && start <= NOW) return false;
  if (overlaps(visit, BREAKS[staffId])) return false;

  return !busy.some((taken) => isTheirs(taken) && overlaps(blocked, taken));
}

export function findFreeStaff(slot: Slot, query: Query): StaffId | null {
  const candidates = query.staffChoice === "any" ? STAFF_IDS : [query.staffChoice];

  return candidates.find((staffId) => isStaffFree(staffId, slot, query)) ?? null;
}

export function nearestFreeSlots(target: Slot, query: Query, limit: number): Slot[] {
  const targetDay = BOOKING_DAYS.indexOf(target.date);

  return BOOKING_DAYS.flatMap((date, dayIndex) =>
    slotStarts(query.offer, query.service)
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
