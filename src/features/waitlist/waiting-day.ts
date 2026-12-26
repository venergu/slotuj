import type { IsoDate } from "@/lib/dates";
import type { DayPart } from "./wait";

export type Demand = { part: DayPart; serviceName: string; staffName: string | null; count: number };
export type WaitingDay = { date: IsoDate; people: number; demands: readonly Demand[] };

export type SavedWait = Omit<Demand, "count"> & { date: IsoDate; clientId: string };

export function groupWaits(waits: readonly SavedWait[]): WaitingDay[] {
  const dates = [...new Set(waits.map(({ date }) => date))];

  return dates.map((date) => {
    const onDay = waits.filter((wait) => wait.date === date);
    const demands = new Map<string, Demand>();

    for (const { part, serviceName, staffName } of onDay) {
      const key = JSON.stringify([part, serviceName, staffName]);
      const count = (demands.get(key)?.count ?? 0) + 1;

      demands.set(key, { part, serviceName, staffName, count });
    }

    return {
      date,
      people: new Set(onDay.map(({ clientId }) => clientId)).size,
      demands: [...demands.values()].sort((a, b) => b.count - a.count),
    };
  });
}
