"use server";

import { clock } from "@/lib/clock";
import { parseIsoDate } from "@/lib/dates";
import { isUuid } from "@/lib/parse";
import { changeVisits, describeSaved, type SavedChange } from "@/server/calendar";
import { requireOwner } from "@/server/session";
import { sendCurrentTerm } from "@/server/visit-emails";
import { parseChange } from "./parse-change";

export async function saveChange(input: unknown, day: unknown): Promise<SavedChange> {
  const { salonId } = await requireOwner();

  const date = parseIsoDate(day) ?? clock().date;
  const change = parseChange(input);

  if (!change) return describeSaved(salonId, date, "Nie udało się zapisać tej zmiany.");

  return changeVisits(salonId, date, change);
}

export async function emailTerm(visitId: unknown): Promise<boolean> {
  const { salonId } = await requireOwner();

  return isUuid(visitId) && sendCurrentTerm(salonId, visitId);
}
