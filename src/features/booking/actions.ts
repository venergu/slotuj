"use server";

import { isShortText, isUuid } from "@/lib/parse";
import { bookVisit, releaseUnpaid, type BookingOutcome } from "@/server/payments";
import { getClient } from "@/server/session";
import { getVisitor } from "@/server/visitor";
import { holdSlot, loadAvailability, type HoldResult } from "@/server/visits";
import type { Availability } from "./availability";
import { findContactProblem, type BookedBy, type Contact } from "./contact";
import { parseSlotRequest } from "./slot-request";

function isContact(contact: Contact): boolean {
  if (!isShortText(contact?.name) || !isShortText(contact?.email)) return false;

  return findContactProblem(contact) === null;
}

async function signedBy({ name, email }: Contact): Promise<BookedBy> {
  const client = await getClient();

  return { name, email, accountId: client?.id ?? null };
}

export async function reserveSlot(input: unknown): Promise<HoldResult> {
  const request = parseSlotRequest(input);

  if (!request) throw new Error("Wrong slot request.");

  return holdSlot(request, await getVisitor());
}

export async function finishBooking(visitId: unknown, contact: Contact): Promise<BookingOutcome> {
  if (!isUuid(visitId) || !isContact(contact)) return { kind: "unpaid" };

  return bookVisit(visitId, await signedBy(contact));
}

type ReleasedSlot = { paid: boolean; availability: Availability };

export async function releaseSlot(salonId: unknown, visitId: unknown): Promise<ReleasedSlot> {
  if (!isShortText(salonId)) throw new Error("Wrong salon.");

  const { paid } = isUuid(visitId) ? await releaseUnpaid(visitId) : { paid: false };

  return { paid, availability: await loadAvailability(salonId) };
}
