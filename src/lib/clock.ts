import { toIsoDate, type IsoDate } from "./dates";

export type Moment = { date: IsoDate; minute: number };

const MS_PER_MINUTE = 60_000;

const WALL_CLOCK = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function clockAt(instant: Date): Moment {
  const parts = WALL_CLOCK.formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  const date = toIsoDate(new Date(Date.UTC(read("year"), read("month") - 1, read("day"))));

  return { date, minute: read("hour") * 60 + read("minute") };
}

export function clock(): Moment {
  return clockAt(new Date());
}

function asIfUtc({ date, minute }: Moment): number {
  return Date.parse(`${date}T00:00:00Z`) + minute * MS_PER_MINUTE;
}

export function toInstant(moment: Moment): Date {
  const wanted = asIfUtc(moment);
  const offsetAt = (time: number) => asIfUtc(clockAt(new Date(time))) - time;
  const guess = wanted - offsetAt(wanted);

  return new Date(wanted - offsetAt(guess));
}
