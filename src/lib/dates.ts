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

const MONTHS = [
  "styczeń",
  "luty",
  "marzec",
  "kwiecień",
  "maj",
  "czerwiec",
  "lipiec",
  "sierpień",
  "wrzesień",
  "październik",
  "listopad",
  "grudzień",
] as const;

export type Month = `${number}-${number}`;

export function toDate(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function toIsoDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10) as IsoDate;
}

export function parseIsoDate(input: unknown): IsoDate | null {
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input)) return null;

  const date = new Date(`${input}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) return null;

  const parsed = toIsoDate(date);

  return parsed === input ? parsed : null;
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

export function monthIn(date: IsoDate): Month {
  return date.slice(0, 7) as Month;
}

export function parseMonth(input: unknown): Month | null {
  const first = parseIsoDate(`${input}-01`);

  return first && monthIn(first);
}

export function monthDates(month: Month): IsoDate[] {
  const dates: IsoDate[] = [];

  for (let date = `${month}-01` as IsoDate; monthIn(date) === month; date = addDays(date, 1)) {
    dates.push(date);
  }

  return dates;
}

export function previousMonth(month: Month): Month {
  return monthIn(addDays(monthDates(month)[0], -1));
}

export function nextMonth(month: Month): Month {
  return monthIn(addDays(monthDates(month)[27], 7));
}

export function formatMonth(month: Month): string {
  const [year, number] = month.split("-");

  return `${MONTHS[Number(number) - 1]} ${year}`;
}

export function mondayOf(date: IsoDate): IsoDate {
  return addDays(date, -((weekdayIndex(date) + 6) % 7));
}

export function workDayFrom(date: IsoDate): IsoDate {
  return weekdayIndex(date) === 0 ? addDays(date, 1) : date;
}

export function weekOf(date: IsoDate): { from: IsoDate; before: IsoDate } {
  const from = mondayOf(date);

  return { from, before: addDays(from, 7) };
}

export function workWeekOf(date: IsoDate): IsoDate[] {
  const monday = mondayOf(date);

  return [0, 1, 2, 3, 4, 5].map((day) => addDays(monday, day));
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
