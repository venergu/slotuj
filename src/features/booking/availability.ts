import type { OpeningHours, StaffId } from "@/data/salon";
import type { Moment } from "@/lib/clock";
import { addDays, weekdayIndex, type IsoDate } from "@/lib/dates";
import { freeStarts } from "@/lib/free-starts";
import { overlaps, type TimeRange } from "@/lib/time";
import {
  currentTeam,
  dayFrame,
  nameOf,
  shiftOn,
  type SalonInfo,
  type SalonPlan,
  type Service,
  type TeamMember,
} from "../salon/plan";

export type StaffChoice = StaffId | "any";
export type Slot = { date: IsoDate; start: number };
export type Wanted = { staffChoice: StaffChoice; slot: Slot | null };
export type StaffTime = TimeRange & { staffId: StaffId; date: IsoDate };
export type Colleague = Pick<TeamMember, "id" | "name" | "pause">;
export type Reservation = {
  salon: SalonInfo;
  service: Service;
  staffId: StaffId;
  staffName: string;
  slot: Slot;
};
export type SlotRequest = {
  salonId: string;
  serviceId: string;
  staffChoice: StaffChoice;
  slot: Slot;
};

export type Offer = {
  salon: SalonInfo;
  team: readonly Colleague[];
  services: readonly Service[];
  opening: OpeningHours;
  frame: TimeRange;
  now: Moment;
  days: readonly IsoDate[];
  working: readonly StaffTime[];
};

export type Availability = { offer: Offer; busy: readonly StaffTime[] };

export type Query = Availability & {
  service: Service;
  staffChoice: StaffChoice;
};

export const HOLD_MINUTES = 10;

const DAYS_SHOWN = 6;
const SUNDAY = 0;
const SHORTEST_STEP = 45;
const MINUTES_IN_DAY = 1440;

export function bookingDays(today: IsoDate): IsoDate[] {
  return Array.from({ length: DAYS_SHOWN + 1 }, (_, index) => addDays(today, index))
    .filter((date) => weekdayIndex(date) !== SUNDAY)
    .slice(0, DAYS_SHOWN);
}

export function buildOffer(salon: SalonInfo, plan: SalonPlan, now: Moment): Offer {
  const team = currentTeam(plan);
  const days = bookingDays(now.date);
  const working = days.flatMap((date) =>
    team.flatMap(({ id: staffId }): StaffTime[] => {
      const shift = shiftOn(plan, staffId, date);

      return shift ? [{ staffId, date, ...shift }] : [];
    }),
  );

  return {
    salon,
    team: team.map(({ id, name, pause }) => ({ id, name, pause })),
    services: plan.services.filter(({ online }) => online),
    opening: plan.opening,
    frame: dayFrame(plan),
    now,
    days,
    working,
  };
}

export function whoPerforms({ offer, service }: Pick<Query, "offer" | "service">): Colleague[] {
  return offer.team.filter(({ id }) => service.staff.includes(id));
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

type BookedTime = Pick<Reservation, "service" | "staffId" | "slot">;

export function toBusyTime({ service, staffId, slot }: BookedTime): StaffTime {
  const { date, start } = slot;

  return { staffId, date, start, end: start + service.minutes + service.pauseAfter };
}

function isStaffFree(staffId: StaffId, slot: Slot, { offer, service, busy }: Query): boolean {
  const { date, start } = slot;
  const visit = { start, end: start + service.minutes };
  const blocked = toBusyTime({ service, staffId, slot });
  const isTheirs = (time: StaffTime) => time.staffId === staffId && time.date === date;
  const working = offer.working.find(isTheirs);
  const pause = offer.team.find(({ id }) => id === staffId)?.pause;

  if (!working || visit.start < working.start || visit.end > working.end) return false;
  if (!service.staff.includes(staffId)) return false;
  if (date === offer.now.date && start <= offer.now.minute) return false;
  if (pause && overlaps(visit, pause)) return false;

  return !busy.some((taken) => isTheirs(taken) && overlaps(blocked, taken));
}

export function findFreeStaff(slot: Slot, query: Query): StaffId | null {
  const everyone = query.offer.team.map(({ id }) => id);
  const candidates = query.staffChoice === "any" ? everyone : [query.staffChoice];

  return candidates.find((staffId) => isStaffFree(staffId, slot, query)) ?? null;
}

export function toReservation(
  { salon, team }: Offer,
  { service, staffId, slot }: BookedTime,
): Reservation {
  return { salon, service, staffId, staffName: nameOf(team, staffId), slot };
}

export function freeSlots(query: Query): Slot[] {
  return query.offer.days.flatMap((date) =>
    slotStarts(query.offer, query.service)
      .map((start) => ({ date, start }))
      .filter((slot) => findFreeStaff(slot, query)),
  );
}

export function nearestFreeSlots(target: Slot, query: Query, limit: number): Slot[] {
  const { days } = query.offer;
  const targetDay = days.indexOf(target.date);

  const distanceTo = ({ date, start }: Slot) =>
    Math.abs(days.indexOf(date) - targetDay) * MINUTES_IN_DAY +
    Math.abs(start - target.start);

  return freeSlots(query)
    .sort((a, b) => distanceTo(a) - distanceTo(b))
    .slice(0, limit);
}
