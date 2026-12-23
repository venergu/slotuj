import { STAFF_IDS, type OpeningHours, type Shift } from "@/data/salon";
import { parseIsoDate } from "@/lib/dates";
import { isRecord, isWholeNumber } from "@/lib/parse";
import type { ShiftChange } from "../salon/plan";
import type { LeaveStatus } from "./schedule";

const HOUR = 60;
const DAY = 24 * HOUR;
const STATUSES: readonly LeaveStatus[] = ["pending", "approved", "rejected"];

function parseHours(input: unknown): Shift | undefined {
  if (input === null) return null;
  if (!isRecord(input)) return undefined;

  const { start, end } = input;

  if (!isWholeNumber(start) || !isWholeNumber(end)) return undefined;
  if (start % HOUR !== 0 || end % HOUR !== 0 || start >= end || end > DAY) return undefined;

  return { start, end };
}

export function parseShiftChange(input: unknown): ShiftChange | null {
  if (!isRecord(input)) return null;

  const staffId = STAFF_IDS.find((id) => id === input.staffId);
  const date = parseIsoDate(input.date);
  const shift = parseHours(input.shift);

  return staffId && date && shift !== undefined ? { staffId, date, shift } : null;
}

export function parseOpening(input: unknown): OpeningHours | null {
  if (!isRecord(input)) return null;

  const weekdays = parseHours(input.weekdays);
  const saturday = parseHours(input.saturday);
  const sunday = parseHours(input.sunday);

  if (weekdays === undefined || saturday === undefined || sunday === undefined) return null;

  return { weekdays, saturday, sunday };
}

export function parseLeaveStatus(input: unknown): LeaveStatus | null {
  return STATUSES.find((status) => status === input) ?? null;
}
