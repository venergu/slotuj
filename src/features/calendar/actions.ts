"use server";

import { changeVisits, describeSaved, type SavedChange } from "@/server/calendar";
import { requireOwner } from "@/server/session";
import { parseChange } from "./parse-change";

export async function saveChange(input: unknown): Promise<SavedChange> {
  const { salonId } = await requireOwner();

  const change = parseChange(input);

  if (!change) return describeSaved(salonId, "Nie udało się zapisać tej zmiany.");

  return changeVisits(salonId, change);
}
