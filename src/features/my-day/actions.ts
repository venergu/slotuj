"use server";

import { isUuid } from "@/lib/parse";
import { getUser } from "@/server/session";
import { finishVisit } from "@/server/visits";

export async function markFinished(visitId: unknown): Promise<boolean> {
  const user = await getUser();

  if (user?.role !== "employee" || !isUuid(visitId)) return false;

  return finishVisit(visitId, user.staffId);
}
