"use server";

import { isShortText, isUuid } from "@/lib/parse";
import {
  confirmHold,
  holdSlot,
  loadBusyTimes,
  releaseHold,
  type HoldResult,
} from "@/server/visits";
import type { BusyTime } from "./availability";
import { findContactProblem, type Contact } from "./contact";
import { parseSlotRequest } from "./slot-request";

export async function reserveSlot(input: unknown): Promise<HoldResult> {
  const request = parseSlotRequest(input);

  if (!request) return { kind: "taken", busy: await loadBusyTimes() };

  return holdSlot(request);
}

export async function payDeposit(visitId: unknown, contact: Contact): Promise<boolean> {
  if (!isUuid(visitId) || !isShortText(contact?.name) || !isShortText(contact?.email)) return false;
  if (findContactProblem(contact)) return false;

  return confirmHold(visitId, contact);
}

export async function releaseSlot(visitId: unknown): Promise<BusyTime[]> {
  if (isUuid(visitId)) await releaseHold(visitId);

  return loadBusyTimes();
}
