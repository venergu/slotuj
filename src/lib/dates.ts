import { capitalize } from "./polish";

export type IsoDate = `${number}-${number}-${number}`;

const WEEKDAYS = [
  { name: "niedziela", genitive: "niedzieli", short: "niedz." },
  { name: "poniedziałek", genitive: "poniedziałku", short: "pon." },
  { name: "wtorek", genitive: "wtorku", short: "wt." },
  { name: "środa", genitive: "środy", short: "śr." },
  { name: "czwartek", genitive: "czwartku", short: "czw." },
  { name: "piątek", genitive: "piątku", short: "pt." },
  { name: "sobota", genitive: "soboty", short: "sob." },
] as const;

const MONTHS_GENITIVE = [
  "stycznia",
  "lutego",
  "marca",
  "kwietnia",
  "maja",
  "czerwca",
  "lipca",
  "sierpnia",
  "września",
  "października",
  "listopada",
  "grudnia",
] as const;

function toUtc(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function weekdayIndex(date: IsoDate): number {
  return toUtc(date).getUTCDay();
}

export function weekdayOf(date: IsoDate) {
  return WEEKDAYS[weekdayIndex(date)];
}

export function dayOfMonth(date: IsoDate): number {
  return toUtc(date).getUTCDate();
}

export function monthOf(date: IsoDate): string {
  return MONTHS_GENITIVE[toUtc(date).getUTCMonth()];
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const moved = toUtc(date);
  moved.setUTCDate(moved.getUTCDate() + days);

  const year = moved.getUTCFullYear();
  const month = String(moved.getUTCMonth() + 1).padStart(2, "0");
  const day = String(moved.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}` as IsoDate;
}

export function formatDayMonth(date: IsoDate): string {
  return `${dayOfMonth(date)} ${monthOf(date)}`;
}

export function formatShortDay(date: IsoDate): string {
  return `${weekdayOf(date).short} ${dayOfMonth(date)}`;
}

export function formatLongDay(date: IsoDate): string {
  return `${capitalize(weekdayOf(date).name)}, ${formatDayMonth(date)}`;
}

export function formatDateSpan(first: IsoDate, last: IsoDate): string {
  const sameMonth = monthOf(first) === monthOf(last);
  const start = sameMonth ? dayOfMonth(first) : formatDayMonth(first);

  return `${start} do ${formatDayMonth(last)}`;
}
