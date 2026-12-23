import type { StaffId } from "@/data/salon";
import type { Moment } from "@/lib/clock";
import type { IsoDate } from "@/lib/dates";
import type { TimeRange } from "@/lib/time";
import { freeGaps, isFinished } from "../calendar/planner";
import type { Visit } from "../calendar/visit";
import { breakOn, type SalonPlan } from "../salon/plan";

export type AgendaItem = { range: TimeRange } & (
  | { kind: "finished" | "current" | "upcoming"; visit: Visit }
  | { kind: "break" }
  | { kind: "free" }
);

type AgendaQuery = {
  plan: SalonPlan;
  visits: readonly Visit[];
  date: IsoDate;
  staffId: StaffId;
  closedIds: ReadonlySet<string>;
  now: Moment;
};

export function buildAgenda(query: AgendaQuery): AgendaItem[] {
  const { plan, visits, date, staffId, closedIds, now } = query;
  const pause = breakOn(plan, staffId, date);
  const own = visits.filter((visit) => visit.date === date && visit.staffId === staffId);
  const lastVisitStart = Math.max(...own.map(({ start }) => start));

  const visitItems = own.map((visit): AgendaItem => {
    const range = { start: visit.start, end: visit.end };

    if (isFinished(visit, now) || closedIds.has(visit.id)) return { kind: "finished", visit, range };
    if (range.start <= now.minute) return { kind: "current", visit, range };

    return { kind: "upcoming", visit, range };
  });

  const gapItems = freeGaps(plan, visits, date, staffId, now)
    .filter(({ start }) => start < lastVisitStart)
    .map((range): AgendaItem => ({ kind: "free", range }));

  const breakItems: AgendaItem[] = pause ? [{ kind: "break", range: pause }] : [];

  const items = [...visitItems, ...gapItems, ...breakItems].sort(
    (a, b) => a.range.start - b.range.start,
  );

  const firstOpen = items.findIndex(({ kind }) => kind !== "finished");

  return items.slice(Math.max(0, firstOpen - 1));
}
