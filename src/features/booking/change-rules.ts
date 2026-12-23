import type { Moment } from "@/lib/clock";
import { addDays } from "@/lib/dates";
import type { Slot } from "./availability";

export function isUpcoming({ date, start }: Slot, now: Moment): boolean {
  return date > now.date || (date === now.date && start > now.minute);
}

export function isDayAhead({ date, start }: Slot, now: Moment): boolean {
  const tomorrow = addDays(now.date, 1);

  return date > tomorrow || (date === tomorrow && start >= now.minute);
}
