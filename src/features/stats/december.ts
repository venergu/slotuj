import { SERVICE_IDS, SERVICES, TEAM_IDS, type ServiceId } from "@/data/brzytwa";
import type { StaffId } from "@/data/salon";
import { weekdayIndex, type IsoDate } from "@/lib/dates";
import { seededRandom } from "@/lib/seeded-random";

export type PastVisit = {
  day: number;
  weekday: number;
  staffId: StaffId;
  serviceId: ServiceId;
  start: number;
};

export type WorkedHour = { staffId: StaffId; weekday: number; hour: number };

const DAYS_IN_DECEMBER = 31;
const SUNDAY = 0;
const SATURDAY = 6;
const OPENS = 600;
const HOLIDAYS = new Set([25, 26]);
const SHORT_DAYS = new Set([24, 31]);
const BUSYNESS = [0, 0.62, 0.5, 0.68, 0.76, 0.95, 0.97];

const DAYS_OFF: Record<StaffId, readonly number[]> = {
  kuba: [0, 2],
  marta: [0, 4],
  igor: [0, 1, 6],
};

const SERVICE_SHARE: readonly [limit: number, serviceId: ServiceId][] = [
  [0.4, "cut"],
  [0.66, "cutAndBeard"],
  [0.78, "beardTrim"],
  [0.9, "shave"],
  [1, "kidsCut"],
];

export function decemberDate(day: number): IsoDate {
  return `2026-12-${String(day).padStart(2, "0")}` as IsoDate;
}

function pickService(roll: number): ServiceId {
  return SERVICE_SHARE.find(([limit]) => roll < limit)?.[1] ?? "kidsCut";
}

function demandAt(day: number, weekday: number, start: number): number {
  const beforeHolidays = day >= 14 && day <= 24 ? 0.14 : 0;

  if (start >= 900) return BUSYNESS[weekday] + 0.2 + beforeHolidays;
  if (start < 780) return BUSYNESS[weekday] - 0.14 + beforeHolidays;

  return BUSYNESS[weekday] + beforeHolidays;
}

function visitsOn(day: number, weekday: number, staffId: StaffId, closes: number): PastVisit[] {
  const visits: PastVisit[] = [];
  let start = OPENS;
  let seed = day * 100 + TEAM_IDS.indexOf(staffId) * 30;

  while (start < closes) {
    seed += 1;

    if (seededRandom(seed) >= demandAt(day, weekday, start)) {
      start += 30;
      continue;
    }

    const serviceId = pickService(seededRandom(seed + 5000));
    const end = start + SERVICES[serviceId].minutes;

    if (end <= closes) visits.push({ day, weekday, staffId, serviceId, start });

    start = end;
  }

  return visits;
}

function buildDecember() {
  const visits: PastVisit[] = [];
  const workedHours: WorkedHour[] = [];

  for (let day = 1; day <= DAYS_IN_DECEMBER; day += 1) {
    const weekday = weekdayIndex(decemberDate(day));

    if (weekday === SUNDAY || HOLIDAYS.has(day)) continue;

    const closes = weekday === SATURDAY || SHORT_DAYS.has(day) ? 900 : 1140;

    for (const staffId of TEAM_IDS) {
      if (DAYS_OFF[staffId].includes(weekday)) continue;

      for (let hour = OPENS / 60; hour < closes / 60; hour += 1) {
        workedHours.push({ staffId, weekday, hour });
      }

      visits.push(...visitsOn(day, weekday, staffId, closes));
    }
  }

  return { visits, workedHours };
}

export const DECEMBER = buildDecember();

export function revenueOf(visits: readonly PastVisit[]): number {
  return visits.reduce((total, { serviceId }) => total + SERVICES[serviceId].price, 0);
}

export function revenueByDay(visits: readonly PastVisit[]) {
  return Array.from({ length: DAYS_IN_DECEMBER }, (_, index) => {
    const onDay = visits.filter(({ day }) => day === index + 1);

    return { day: index + 1, revenue: revenueOf(onDay), visits: onDay.length };
  });
}

export function revenueByService(visits: readonly PastVisit[]) {
  return SERVICE_IDS.map((serviceId) => {
    const ofService = visits.filter((visit) => visit.serviceId === serviceId);

    return { serviceId, revenue: revenueOf(ofService), visits: ofService.length };
  }).sort((a, b) => b.revenue - a.revenue);
}

type IdleQuery = {
  visits: readonly PastVisit[];
  workedHours: readonly WorkedHour[];
  weekday: number;
  hour: number;
};

export function idlePercent({ visits, workedHours, weekday, hour }: IdleQuery): number | null {
  const available =
    workedHours.filter((worked) => worked.weekday === weekday && worked.hour === hour).length * 60;

  if (available === 0) return null;

  const hourStart = hour * 60;
  const busy = visits
    .filter((visit) => visit.weekday === weekday)
    .reduce((total, { start, serviceId }) => {
      const end = start + SERVICES[serviceId].minutes;
      const shared = Math.min(end, hourStart + 60) - Math.max(start, hourStart);

      return total + Math.max(0, shared);
    }, 0);

  return Math.round(Math.max(0, 1 - busy / available) * 100);
}
