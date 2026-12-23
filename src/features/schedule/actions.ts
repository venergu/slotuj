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

async function describe(salonId: string, problem: string | null): Promise<SavedSchedule> {
  return { problem, saved: await loadSchedule(salonId) };
}

export async function saveShift(input: unknown): Promise<SavedSchedule> {
  const { salonId } = await requireOwner();

  const change = parseShiftChange(input);

  return describe(salonId, change ? await changeShifts(salonId, [change]) : NOT_SAVED);
}

export async function copyWeek(input: unknown): Promise<SavedSchedule> {
  const { salonId } = await requireOwner();

  const date = parseIsoDate(input);

  return describe(salonId, date ? await copyToNextWeek(salonId, date) : NOT_SAVED);
}

export async function saveOpening(input: unknown): Promise<SavedSchedule> {
  const { salonId } = await requireOwner();

  const opening = parseOpening(input);

  return describe(salonId, opening ? await changeOpening(salonId, opening) : NOT_SAVED);
}

export async function answerLeave(id: unknown, input: unknown): Promise<SavedSchedule> {
  const { salonId } = await requireOwner();

  const status = parseLeaveStatus(input);

  return describe(salonId, isUuid(id) && status ? await decideLeave(salonId, id, status) : NOT_SAVED);
}
