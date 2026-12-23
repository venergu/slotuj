import { overlaps, type TimeRange } from "./time";

export type FreeStartsQuery = {
  shift: TimeRange;
  busy: readonly TimeRange[];
  minutes: number;
  step: number;
};

export function freeStarts({
  shift,
  busy,
  minutes,
  step,
}: FreeStartsQuery): number[] {
  const starts: number[] = [];

  for (let start = shift.start; start + minutes <= shift.end; start += step) {
    const visit = { start, end: start + minutes };

    if (busy.some((taken) => overlaps(visit, taken))) continue;
    starts.push(start);
  }
  return starts;
}
