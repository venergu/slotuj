import type { IsoDate } from "@/lib/dates";
import type { TimeRange } from "@/lib/time";

export const PRODUCT_NAME = "Okienko";

export type StaffId = string;

export type Shift = TimeRange | null;

export type DayKind = "weekdays" | "saturday" | "sunday";

export const DAY_KINDS: readonly DayKind[] = ["weekdays", "saturday", "sunday"];

export type OpeningHours = Record<DayKind, TimeRange | null>;

export const OPENING: TimeRange = { start: 600, end: 1140 };

export const USUAL_OPENING: OpeningHours = {
  weekdays: OPENING,
  saturday: { start: 600, end: 900 },
  sunday: null,
};

export const TODAY: IsoDate = "2027-01-13";
export const NOW = 740;

export const WEEK: readonly IsoDate[] = [
  "2027-01-11",
  "2027-01-12",
  "2027-01-13",
  "2027-01-14",
  "2027-01-15",
  "2027-01-16",
];
