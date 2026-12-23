import type { Visit } from "@/features/calendar/visit";
import { plannedShift, type ShiftChange } from "@/features/salon/plan";
import { mondayOf, monthDates, monthIn, previousMonth, weekdayIndex, type IsoDate } from "@/lib/dates";
import { seededRandom } from "@/lib/seeded-random";
import { overlaps } from "@/lib/time";
import { BRZYTWA_PLAN, SERVICES, TEAM_IDS, type ServiceId } from "./brzytwa";
import { CLIENTS } from "./demo-visits";
import type { Shift, StaffId } from "./salon";

const SUNDAY = 0;
const SATURDAY = 6;
const OPENS = 600;
const SHORT_DAYS = new Set(["12-24", "12-31"]);
const HOLIDAYS = new Set([
  "01-01",
  "01-06",
  "05-01",
  "05-03",
  "08-15",
  "11-01",
  "11-11",
  "12-25",
  "12-26",
]);
const BUSYNESS = [0, 0.62, 0.5, 0.68, 0.76, 0.95, 0.97];

const SERVICE_SHARE: readonly [limit: number, serviceId: ServiceId][] = [
  [0.4, "cut"],
  [0.66, "cutAndBeard"],
  [0.78, "beardTrim"],
  [0.9, "shave"],
  [1, "kidsCut"],
];

const dayOfYear = (date: IsoDate) => date.slice(5);

function pickService(roll: number): ServiceId {
  return SERVICE_SHARE.find(([limit]) => roll < limit)?.[1] ?? "kidsCut";
}

function demandAt(date: IsoDate, start: number): number {
  const weekday = weekdayIndex(date);
  const day = dayOfYear(date);
  const beforeHolidays = day >= "12-14" && day <= "12-24" ? 0.14 : 0;

  if (start >= 900) return BUSYNESS[weekday] + 0.2 + beforeHolidays;
  if (start < 780) return BUSYNESS[weekday] - 0.14 + beforeHolidays;

  return BUSYNESS[weekday] + beforeHolidays;
}

type WorkDay = { date: IsoDate; index: number; staffId: StaffId; closes: number };

function visitsOn({ date, index, staffId, closes }: WorkDay): Omit<Visit, "id">[] {
  const visits: Omit<Visit, "id">[] = [];
  const pause = BRZYTWA_PLAN.team.find(({ id }) => id === staffId)?.pause;
  let start = OPENS;
  let seed = (index + 1) * 100 + TEAM_IDS.indexOf(staffId) * 30;

  while (start < closes) {
    seed += 1;

    if (seededRandom(seed) >= demandAt(date, start)) {
      start += 30;
      continue;
    }

    const serviceId = pickService(seededRandom(seed + 5000));
    const { name, minutes, price, deposit } = SERVICES[serviceId];
    const end = start + minutes;

    if (pause && overlaps({ start, end }, pause)) {
      start = pause.end;
      continue;
    }

    if (end <= closes) {
      visits.push({
        date,
        staffId,
        start,
        end,
        pauseAfter: 0,
        serviceId,
        serviceName: name,
        price,
        deposit,
        client: CLIENTS[seed % CLIENTS.length],
        email: null,
        depositPaid: true,
        paidByCard: false,
        finished: false,
      });
    }

    start = end;
  }

  return visits;
}

function shiftIn(date: IsoDate, staffId: StaffId): Shift {
  if (HOLIDAYS.has(dayOfYear(date)) || !plannedShift(BRZYTWA_PLAN, staffId, date)) return null;

  const isShort = weekdayIndex(date) === SATURDAY || SHORT_DAYS.has(dayOfYear(date));

  return { start: OPENS, end: isShort ? 900 : 1140 };
}

export function demoHistory(today: IsoDate) {
  const thisMonth = monthIn(today);
  const dates = [...monthDates(previousMonth(thisMonth)), ...monthDates(thisMonth)];
  const thisWeek = mondayOf(today);
  const visits: Omit<Visit, "id">[] = [];
  const shiftChanges: ShiftChange[] = [];

  for (const [index, date] of dates.entries()) {
    if (date >= thisWeek) break;
    if (weekdayIndex(date) === SUNDAY) continue;

    for (const staffId of TEAM_IDS) {
      const shift = shiftIn(date, staffId);
      const usual = plannedShift(BRZYTWA_PLAN, staffId, date);

      if (shift?.start !== usual?.start || shift?.end !== usual?.end) {
        shiftChanges.push({ staffId, date, shift });
      }

      if (shift) visits.push(...visitsOn({ date, index, staffId, closes: shift.end }));
    }
  }

  return { visits, shiftChanges };
}
