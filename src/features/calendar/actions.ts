"use server";

import { TODAY } from "@/data/salon";
import { parseIsoDate } from "@/lib/dates";
import { changeVisits, describeSaved, type SavedChange } from "@/server/calendar";
import { requireOwner } from "@/server/session";
import { parseChange } from "./parse-change";

export async function saveChange(input: unknown, day: unknown): Promise<SavedChange> {
  const { salonId } = await requireOwner();

  const date = parseIsoDate(day) ?? TODAY;
  const change = parseChange(input);

  if (!change) return describeSaved(salonId, date, "Nie udało się zapisać tej zmiany.");

  return changeVisits(salonId, date, change);
}
