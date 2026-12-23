"use server";

import { isUuid } from "@/lib/parse";
import { finishVisit } from "@/server/visits";

export async function markFinished(visitId: unknown): Promise<boolean> {
  return isUuid(visitId) && finishVisit(visitId);
}
