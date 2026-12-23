"use server";

import type { StaffId } from "@/data/salon";
import { parseIsoDate } from "@/lib/dates";
import { isUuid } from "@/lib/parse";
import type { SaveResult } from "@/lib/use-saved";
import { loadLeaves, requestLeave, withdrawLeave } from "@/server/schedule";
import { getUser, requireEmployee } from "@/server/session";
import { finishVisit } from "@/server/visits";
import type { Leave } from "../schedule/schedule";

type SavedLeaves = SaveResult<readonly Leave[]>;

export async function markFinished(visitId: unknown): Promise<boolean> {
  const user = await getUser();

  if (user?.role !== "employee" || !isUuid(visitId)) return false;

  return finishVisit(visitId, user.staffId);
}

async function describe(staffId: StaffId, problem: string | null): Promise<SavedLeaves> {
  return { problem, saved: await loadLeaves(staffId) };
}

export async function askForLeave(first: unknown, last: unknown): Promise<SavedLeaves> {
  const { staffId } = await requireEmployee();
  const from = parseIsoDate(first);
  const to = parseIsoDate(last);

  if (!from || !to) return describe(staffId, "Wybierz pierwszy i ostatni dzień urlopu.");

  return describe(staffId, await requestLeave(staffId, { from, to }));
}

export async function cancelLeave(id: unknown): Promise<SavedLeaves> {
  const { staffId } = await requireEmployee();
  const withdrawn = isUuid(id) && (await withdrawLeave(id, staffId));

  return describe(staffId, withdrawn ? null : "Tej prośby nie można już wycofać.");
}
