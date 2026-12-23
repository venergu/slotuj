"use server";

import { isShortText } from "@/lib/parse";
import type { SaveResult } from "@/lib/use-saved";
import {
  addService,
  archiveService,
  loadPlan,
  setServiceOnline,
  updateService,
} from "@/server/salon";
import { requireOwner } from "@/server/session";
import { currentTeam, type Service } from "../salon/plan";
import { parseForm, readForm } from "./catalog";

type SavedServices = SaveResult<readonly Service[]>;

const NOT_SAVED = "Nie udało się zapisać usługi.";
const SERVICE_GONE = "Tej usługi już nie ma.";

async function describe(salonId: string, problem: string | null): Promise<SavedServices> {
  return { problem, saved: (await loadPlan(salonId)).services };
}

export async function saveService(
  id: unknown,
  input: unknown,
): Promise<SavedServices & { id: string | null }> {
  const { salonId } = await requireOwner();
  const team = currentTeam(await loadPlan(salonId));
  const form = readForm(
    input,
    team.map(({ id }) => id),
  );
  const parsed = form && parseForm(form);

  if (!parsed) return { ...(await describe(salonId, NOT_SAVED)), id: null };
  if (!parsed.ok) return { ...(await describe(salonId, parsed.problem)), id: null };
  if (id === null) {
    const added = await addService(salonId, parsed.values);

    return { ...(await describe(salonId, null)), id: added };
  }
  if (!isShortText(id)) return { ...(await describe(salonId, NOT_SAVED)), id: null };

  const updated = await updateService(salonId, id, parsed.values);

  return { ...(await describe(salonId, updated ? null : SERVICE_GONE)), id };
}

export async function toggleOnline(id: unknown, online: unknown): Promise<SavedServices> {
  const { salonId } = await requireOwner();

  if (!isShortText(id) || typeof online !== "boolean") return describe(salonId, NOT_SAVED);

  await setServiceOnline(salonId, id, online);

  return describe(salonId, null);
}

export async function removeService(id: unknown): Promise<SavedServices> {
  const { salonId } = await requireOwner();

  if (!isShortText(id)) return describe(salonId, NOT_SAVED);

  await archiveService(salonId, id);

  return describe(salonId, null);
}
