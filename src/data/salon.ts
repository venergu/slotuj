import { weekdayIndex, type IsoDate } from "@/lib/dates";
import type { TimeRange } from "@/lib/time";

export const PRODUCT_NAME = "Okienko";

export const SALON = {
  name: "Zakład Brzytwa",
  kind: "barber",
  street: "ul. Długa 14",
  city: "Gdańsk",
  owner: "Olga Brzoza",
} as const;

type DemoService = {
  name: string;
  minutes: number;
  price: number;
  deposit: number;
};

export type ServiceId = "cut" | "cutAndBeard" | "beardTrim" | "shave" | "kidsCut";

export const SERVICE_IDS: readonly ServiceId[] = [
  "cut",
  "cutAndBeard",
  "beardTrim",
  "shave",
  "kidsCut",
];

export const SERVICES: Record<ServiceId, DemoService> = {
  cut: { name: "Strzyżenie męskie", minutes: 45, price: 90, deposit: 20 },
  cutAndBeard: { name: "Strzyżenie i broda", minutes: 75, price: 140, deposit: 30 },
  beardTrim: { name: "Trymowanie brody", minutes: 30, price: 60, deposit: 20 },
  shave: { name: "Golenie brzytwą", minutes: 45, price: 80, deposit: 20 },
  kidsCut: { name: "Strzyżenie dziecka", minutes: 30, price: 70, deposit: 20 },
};

export type StaffId = "kuba" | "marta" | "igor";

export const STAFF_IDS: readonly StaffId[] = ["kuba", "marta", "igor"];

export const STAFF: Record<
  StaffId,
  { name: string; firstName: string; genitive: string }
> = {
  kuba: { name: "Kuba Wrona", firstName: "Kuba", genitive: "Kuby Wrony" },
  marta: { name: "Marta Lis", firstName: "Marta", genitive: "Marty Lis" },
  igor: { name: "Igor Sowa", firstName: "Igor", genitive: "Igora Sowy" },
};

export const OPENING: TimeRange = { start: 600, end: 1140 };

export type DayKind = "weekdays" | "saturday" | "sunday";

export const DAY_KINDS: readonly DayKind[] = ["weekdays", "saturday", "sunday"];

export type OpeningHours = Record<DayKind, TimeRange | null>;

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

export type Shift = TimeRange | null;

const shift = (startHour: number, endHour: number): TimeRange => ({
  start: startHour * 60,
  end: endHour * 60,
});

export const SHIFTS: Record<StaffId, readonly Shift[]> = {
  kuba: [shift(10, 18), null, shift(10, 19), shift(10, 19), shift(10, 19), shift(10, 15)],
  marta: [shift(10, 19), shift(10, 19), shift(10, 19), null, shift(11, 19), shift(10, 15)],
  igor: [null, shift(11, 19), shift(11, 19), shift(10, 18), shift(10, 19), null],
};

export const BREAKS: Record<StaffId, TimeRange> = {
  kuba: { start: 780, end: 810 },
  marta: { start: 780, end: 810 },
  igor: { start: 840, end: 870 },
};

export function usualShift(staffId: StaffId, date: IsoDate): Shift {
  return SHIFTS[staffId][weekdayIndex(date) - 1] ?? null;
}
