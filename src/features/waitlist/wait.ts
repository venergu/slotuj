import type { IsoDate } from "@/lib/dates";
import { isRecord, isShortText } from "@/lib/parse";
import { formatTime } from "@/lib/time";
import {
  bookingDays,
  dayWindows,
  fittingStarts,
  type Query,
  type StaffChoice,
} from "../booking/availability";
import type { SalonInfo } from "../salon/plan";

export const DAY_PARTS = ["any", "morning", "afternoon", "evening"] as const;

export type DayPart = (typeof DAY_PARTS)[number];
export type Moments = { date: IsoDate; part: DayPart };
export type Wish = Moments & { salonId: string; serviceId: string; staffChoice: StaffChoice };
export type Outlook =
  | { kind: "free"; starts: readonly number[]; fitting: readonly number[] }
  | { kind: "full" | "closed" };

export type MyWait = Moments & {
  id: string;
  salon: SalonInfo;
  serviceId: string;
  serviceName: string;
  staffId: string | null;
  staffName: string | null;
  free: readonly number[];
};

const NOON = 720;
const FOUR = 960;
const MIDNIGHT = 1440;

const HOURS: Record<DayPart, readonly [from: number, before: number]> = {
  any: [0, MIDNIGHT],
  morning: [0, NOON],
  afternoon: [NOON, FOUR],
  evening: [FOUR, MIDNIGHT],
};

export const PART_NAME: Record<DayPart, { name: string; hours: string }> = {
  any: { name: "Cały dzień", hours: "każda godzina" },
  morning: { name: "Rano", hours: "przed 12:00" },
  afternoon: { name: "Po południu", hours: "od 12:00 do 16:00" },
  evening: { name: "Wieczorem", hours: "od 16:00" },
};

export function outlook(query: Query, { date, part }: Moments): Outlook {
  const [from, before] = HOURS[part];
  const isInPart = (start: number) => start >= from && start < before;
  const fitting = fittingStarts(date, query).filter(isInPart);

  if (fitting.length > 0) {
    const shown = dayWindows(date, query).flatMap(({ slot }) => slot?.start ?? []);
    const starts = shown.filter(isInPart);

    return { kind: "free", starts: starts.length > 0 ? starts : fitting.slice(0, 1), fitting };
  }

  const isOpen = fittingStarts(date, { ...query, busy: [] }).some(isInPart);

  return { kind: isOpen ? "full" : "closed" };
}

export function firstFull(query: Query): Moments | null {
  const moments = query.offer.days.flatMap((date) => DAY_PARTS.map((part) => ({ date, part })));

  return moments.find((moment) => outlook(query, moment).kind === "full") ?? null;
}

export function firstFree(query: Query): Moments | null {
  const [, ...ahead] = query.offer.days;
  const [, ...parts] = DAY_PARTS;
  const moments = ahead.flatMap((date) => parts.map((part) => ({ date, part })));

  return moments.find((moment) => outlook(query, moment).kind === "free") ?? null;
}

export function parseWish(input: unknown, today: IsoDate): Wish | null {
  if (!isRecord(input)) return null;

  const { salonId, serviceId, staffChoice } = input;
  const date = bookingDays(today).find((day) => day === input.date);
  const part = DAY_PARTS.find((name) => name === input.part);

  if (!isShortText(salonId) || !isShortText(serviceId) || !isShortText(staffChoice)) return null;

  return date && part ? { salonId, serviceId, staffChoice, date, part } : null;
}

export function describePart(part: DayPart): string {
  const { name, hours } = PART_NAME[part];

  return part === "any" ? name.toLowerCase() : `${name.toLowerCase()}, ${hours}`;
}

export function slotPath({ salon, serviceId, staffId, date }: MyWait, start: number): string {
  const query = new URLSearchParams({
    usluga: serviceId,
    osoba: staffId ?? "any",
    dzien: date,
    godzina: formatTime(start),
  });

  return `/salon/${salon.id}?${query}`;
}
