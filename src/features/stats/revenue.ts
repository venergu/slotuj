import type { StaffId } from "@/data/salon";
import { weekdayIndex, type IsoDate } from "@/lib/dates";
import type { TimeRange } from "@/lib/time";
import type { Visit } from "../calendar/visit";
import { breakOn, shiftOn, type SalonPlan } from "../salon/plan";

export type PastVisit = Pick<
  Visit,
  "date" | "staffId" | "serviceId" | "serviceName" | "start" | "end" | "price"
>;

export type WorkTime = TimeRange & { staffId: StaffId; weekday: number };

export type DayRevenue = { date: IsoDate; revenue: number; visits: number };

export function workTimes(plan: SalonPlan, dates: readonly IsoDate[]): WorkTime[] {
  return dates.flatMap((date) =>
    plan.team.flatMap(({ id: staffId }): WorkTime[] => {
      const shift = shiftOn(plan, staffId, date);
      const pause = breakOn(plan, staffId, date);
      const weekday = weekdayIndex(date);

      if (!shift) return [];
      if (!pause) return [{ staffId, weekday, ...shift }];

      return [
        { staffId, weekday, start: shift.start, end: pause.start },
        { staffId, weekday, start: pause.end, end: shift.end },
      ].filter(({ start, end }) => start < end);
    }),
  );
}

export function revenueOf(visits: readonly PastVisit[]): number {
  return visits.reduce((total, { price }) => total + price, 0);
}

export function revenueByDay(
  visits: readonly PastVisit[],
  dates: readonly IsoDate[],
): DayRevenue[] {
  return dates.map((date) => {
    const onDay = visits.filter((visit) => visit.date === date);

    return { date, revenue: revenueOf(onDay), visits: onDay.length };
  });
}

export function revenueByService(visits: readonly PastVisit[]) {
  const services = new Map<string, PastVisit[]>();

  for (const visit of visits) {
    services.set(visit.serviceId, [...(services.get(visit.serviceId) ?? []), visit]);
  }

  return [...services]
    .map(([serviceId, ofService]) => ({
      serviceId,
      name: ofService[ofService.length - 1].serviceName,
      revenue: revenueOf(ofService),
      visits: ofService.length,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

type IdleQuery = {
  visits: readonly PastVisit[];
  working: readonly WorkTime[];
  weekday: number;
  hour: number;
};

function minutesWithin(times: readonly TimeRange[], hour: number): number {
  const hourStart = hour * 60;

  return times.reduce((total, { start, end }) => {
    const shared = Math.min(end, hourStart + 60) - Math.max(start, hourStart);

    return total + Math.max(0, shared);
  }, 0);
}

export function idlePercent({ visits, working, weekday, hour }: IdleQuery): number | null {
  const available = minutesWithin(
    working.filter((time) => time.weekday === weekday),
    hour,
  );

  if (available === 0) return null;

  const busy = minutesWithin(
    visits.filter(({ date }) => weekdayIndex(date) === weekday),
    hour,
  );

  return Math.round(Math.max(0, 1 - busy / available) * 100);
}
