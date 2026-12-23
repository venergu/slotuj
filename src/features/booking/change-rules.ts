import { NOW, TODAY } from "@/data/salon";
import { addDays } from "@/lib/dates";
import type { Slot } from "./availability";

const TOMORROW = addDays(TODAY, 1);

export function isUpcoming({ date, start }: Slot): boolean {
  return date > TODAY || (date === TODAY && start > NOW);
}

export function isDayAhead({ date, start }: Slot): boolean {
  return date > TOMORROW || (date === TOMORROW && start >= NOW);
}
