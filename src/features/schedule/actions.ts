"use server";

import type { SaveResult } from "@/lib/use-saved";
import { parseIsoDate } from "@/lib/dates";
import { isUuid } from "@/lib/parse";
import {
  changeOpening,
  changeShifts,
  copyToNextWeek,
  decideLeave,
  loadSchedule,
} from "@/server/schedule";
import { requireOwner } from "@/server/session";
import { parseLeaveStatus, parseOpening, parseShiftChange } from "./parse-schedule";
import type { Schedule } from "./schedule";

type SavedSchedule = SaveResult<Schedule>;

const NOT_SAVED = "Nie udało się zapisać tej zmiany.";

async function describe(problem: string | null): Promise<SavedSchedule> {
  return { problem, saved: await loadSchedule() };
}

export async function saveShift(input: unknown): Promise<SavedSchedule> {
  await requireOwner();

  const change = parseShiftChange(input);

  return describe(change ? await changeShifts([change]) : NOT_SAVED);
}

export async function copyWeek(input: unknown): Promise<SavedSchedule> {
  await requireOwner();

  const date = parseIsoDate(input);

  return describe(date ? await copyToNextWeek(date) : NOT_SAVED);
}

export async function saveOpening(input: unknown): Promise<SavedSchedule> {
  await requireOwner();

  const opening = parseOpening(input);

  return describe(opening ? await changeOpening(opening) : NOT_SAVED);
}

export async function answerLeave(id: unknown, input: unknown): Promise<SavedSchedule> {
  await requireOwner();

  const status = parseLeaveStatus(input);

  return describe(isUuid(id) && status ? await decideLeave(id, status) : NOT_SAVED);
}
