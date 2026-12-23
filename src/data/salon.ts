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
