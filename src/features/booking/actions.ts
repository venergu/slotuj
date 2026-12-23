"use server";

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

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const LONGEST_TEXT = 200;

function isVisitId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.length <= LONGEST_TEXT;
}

export async function reserveSlot(input: unknown): Promise<HoldResult> {
  const request = parseSlotRequest(input);

  if (!request) return { kind: "taken", busy: await loadBusyTimes() };

  return holdSlot(request);
}

export async function payDeposit(visitId: unknown, contact: Contact): Promise<boolean> {
  if (!isVisitId(visitId) || !isText(contact?.name) || !isText(contact?.email)) return false;
  if (findContactProblem(contact)) return false;

  return confirmHold(visitId, contact);
}

export async function releaseSlot(visitId: unknown): Promise<BusyTime[]> {
  if (isVisitId(visitId)) await releaseHold(visitId);

  return loadBusyTimes();
}
