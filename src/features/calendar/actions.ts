"use server";

import { changeVisits, type SavedChange } from "@/server/calendar";
import { requireOwner } from "@/server/session";
import { loadVisits } from "@/server/visits";
import { parseChange } from "./parse-change";

export async function saveChange(input: unknown): Promise<SavedChange> {
  await requireOwner();

  const change = parseChange(input);

  if (!change) return { problem: "Nie udało się zapisać tej zmiany.", visits: await loadVisits() };

  return changeVisits(change);
}
