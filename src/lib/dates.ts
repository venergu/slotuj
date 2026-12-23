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

export function toDate(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function toIsoDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10) as IsoDate;
}

export function weekdayIndex(date: IsoDate): number {
  return toDate(date).getUTCDay();
}

export function weekdayOf(date: IsoDate) {
  return WEEKDAYS[weekdayIndex(date)];
}

export function dayOfMonth(date: IsoDate): number {
  return toDate(date).getUTCDate();
}

export function monthOf(date: IsoDate): string {
  return MONTHS_GENITIVE[toDate(date).getUTCMonth()];
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const moved = toDate(date);
  moved.setUTCDate(moved.getUTCDate() + days);

  return toIsoDate(moved);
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
