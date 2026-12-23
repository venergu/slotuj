"use server";

import { isShortText, isUuid } from "@/lib/parse";
import {
  confirmHold,
  holdSlot,
  loadAvailability,
  releaseHold,
  type HoldResult,
} from "@/server/visits";
import type { Availability } from "./availability";
import { findContactProblem, type Contact } from "./contact";
import { parseSlotRequest } from "./slot-request";

export async function reserveSlot(input: unknown): Promise<HoldResult> {
  const request = parseSlotRequest(input);

  if (!request) return { kind: "taken", availability: await loadAvailability() };

  return holdSlot(request);
}

export async function payDeposit(visitId: unknown, contact: Contact): Promise<boolean> {
  if (!isUuid(visitId) || !isShortText(contact?.name) || !isShortText(contact?.email)) return false;
  if (findContactProblem(contact)) return false;

  return confirmHold(visitId, contact);
}

export async function releaseSlot(visitId: unknown): Promise<Availability> {
  if (isUuid(visitId)) await releaseHold(visitId);

  return loadAvailability();
}
