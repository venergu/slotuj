"use server";

import { isShortText } from "@/lib/parse";
import type { SaveResult } from "@/lib/use-saved";
import {
  addService,
  archiveService,
  loadServices,
  setServiceOnline,
  updateService,
} from "@/server/salon";
import { requireOwner } from "@/server/session";
import type { Service } from "../salon/plan";
import { parseForm, readForm } from "./catalog";

type SavedServices = SaveResult<readonly Service[]>;

const NOT_SAVED = "Nie udało się zapisać usługi.";
const SERVICE_GONE = "Tej usługi już nie ma.";

async function describe(problem: string | null): Promise<SavedServices> {
  return { problem, saved: await loadServices() };
}

export async function saveService(
  id: unknown,
  input: unknown,
): Promise<SavedServices & { id: string | null }> {
  await requireOwner();

  const form = readForm(input);
  const parsed = form && parseForm(form);

  if (!parsed) return { ...(await describe(NOT_SAVED)), id: null };
  if (!parsed.ok) return { ...(await describe(parsed.problem)), id: null };
  if (id === null) {
    const added = await addService(parsed.values);

    return { ...(await describe(null)), id: added };
  }
  if (!isShortText(id)) return { ...(await describe(NOT_SAVED)), id: null };

  const updated = await updateService(id, parsed.values);

  return { ...(await describe(updated ? null : SERVICE_GONE)), id };
}

export async function toggleOnline(id: unknown, online: unknown): Promise<SavedServices> {
  await requireOwner();

  if (!isShortText(id) || typeof online !== "boolean") return describe(NOT_SAVED);

  await setServiceOnline(id, online);

  return describe(null);
}

export async function removeService(id: unknown): Promise<SavedServices> {
  await requireOwner();

  if (!isShortText(id)) return describe(NOT_SAVED);

  await archiveService(id);

  return describe(null);
}
