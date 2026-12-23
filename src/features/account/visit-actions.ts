"use server";

import { redirect } from "next/navigation";
import { isShortText, isUuid } from "@/lib/parse";
import type { SaveResult } from "@/lib/use-saved";
import { cancelOwnVisit, moveOwnVisit } from "@/server/client-visits";
import { requireClient } from "@/server/session";
import { loadClientVisits, type ClientVisit } from "@/server/visits";
import { parseSlot } from "../booking/slot-request";

const WRONG = "Nie udało się zapisać tej zmiany.";

export async function cancelMyVisit(
  visitId: unknown,
): Promise<SaveResult<readonly ClientVisit[]>> {
  const { id } = await requireClient();
  const problem = isUuid(visitId) ? await cancelOwnVisit(id, visitId) : WRONG;

  return { problem, saved: await loadClientVisits(id) };
}

export async function moveMyVisit(
  visitId: unknown,
  staffChoice: unknown,
  input: unknown,
): Promise<string> {
  const { id } = await requireClient();
  const slot = parseSlot(input);

  if (!isUuid(visitId) || !isShortText(staffChoice) || !slot) return WRONG;

  const problem = await moveOwnVisit(id, { id: visitId, staffChoice, slot });

  if (problem) return problem;

  redirect("/konto");
}
