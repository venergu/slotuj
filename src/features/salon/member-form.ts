import type { OpeningHours, Shift } from "@/data/salon";
import { isRecord, isShortText, isWholeNumber } from "@/lib/parse";
import type { TimeRange } from "@/lib/time";
import { parseHours } from "../schedule/parse-schedule";
import type { TeamMember } from "./plan";
import type { Parsed } from "./salon-form";

export type MemberValues = { name: string; pause: TimeRange | null; week: readonly Shift[] };

export const PAUSE_LENGTHS: readonly number[] = [15, 30, 45, 60];
export const LONGEST_PERSON_NAME = 60;
const DAYS_IN_WEEK = 7;
const QUARTER = 15;
const DAY = 24 * 60;
const SUNDAY = 0;
const SATURDAY = 6;

export function usualWeek({ weekdays, saturday, sunday }: OpeningHours): Shift[] {
  return Array.from({ length: DAYS_IN_WEEK }, (_, weekday) => {
    if (weekday === SUNDAY) return sunday;

    return weekday === SATURDAY ? saturday : weekdays;
  });
}

export function toMemberValues({ name, pause, week }: TeamMember): MemberValues {
  return { name, pause, week };
}

function parsePause(input: unknown): TimeRange | null | undefined {
  if (input === null) return null;
  if (!isRecord(input)) return undefined;

  const { start, end } = input;

  if (!isWholeNumber(start) || !isWholeNumber(end)) return undefined;
  if (start % QUARTER !== 0 || !PAUSE_LENGTHS.includes(end - start) || end > DAY) return undefined;

  return { start, end };
}

export function parseMember(input: unknown): Parsed<MemberValues> {
  const refusal = { ok: false, problem: "Nie udało się zapisać tej osoby." } as const;

  if (!isRecord(input) || !isShortText(input.name) || !Array.isArray(input.week)) return refusal;

  const name = input.name.trim().replace(/\s+/g, " ");
  const pause = parsePause(input.pause);
  const week = input.week.map(parseHours).filter((shift) => shift !== undefined);

  if (!name) return { ok: false, problem: "Wpisz imię i nazwisko." };
  if (name.length > LONGEST_PERSON_NAME) {
    return { ok: false, problem: "Imię i nazwisko może mieć najwyżej 60 znaków." };
  }
  if (pause === undefined || input.week.length !== DAYS_IN_WEEK || week.length !== DAYS_IN_WEEK) {
    return refusal;
  }

  return { ok: true, values: { name, pause, week } };
}
