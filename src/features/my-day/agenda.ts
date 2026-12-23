import { BREAKS, NOW, type StaffId } from "@/data/salon";
import type { IsoDate } from "@/lib/dates";
import type { TimeRange } from "@/lib/time";
import type { Visit } from "../calendar/demo-visits";
import { freeGaps, visitRange } from "../calendar/planner";

export type AgendaItem = { range: TimeRange } & (
  | { kind: "finished" | "current" | "upcoming"; visit: Visit }
  | { kind: "break" }
  | { kind: "free" }
);

type AgendaQuery = {
  visits: readonly Visit[];
  date: IsoDate;
  staffId: StaffId;
  closedIds: ReadonlySet<number>;
};

export function buildAgenda({ visits, date, staffId, closedIds }: AgendaQuery): AgendaItem[] {
  const own = visits.filter((visit) => visit.date === date && visit.staffId === staffId);
  const lastVisitStart = Math.max(...own.map(({ start }) => start));

  const visitItems = own.map((visit): AgendaItem => {
    const range = visitRange(visit);

    if (range.end <= NOW || closedIds.has(visit.id)) return { kind: "finished", visit, range };
    if (range.start <= NOW) return { kind: "current", visit, range };

    return { kind: "upcoming", visit, range };
  });

  const gapItems = freeGaps(visits, date, staffId)
    .filter(({ start }) => start < lastVisitStart)
    .map((range): AgendaItem => ({ kind: "free", range }));

  const items = [
    ...visitItems,
    ...gapItems,
    { kind: "break" as const, range: BREAKS[staffId] },
  ].sort((a, b) => a.range.start - b.range.start);

  const firstOpen = items.findIndex(({ kind }) => kind !== "finished");

  return items.slice(Math.max(0, firstOpen - 1));
}
