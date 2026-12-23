"use server";

import { isShortText, isUuid } from "@/lib/parse";
import {
  confirmWithoutCard,
  releaseUnpaid,
  settlePayment,
  startPayment,
  type PaymentOutcome,
  type StartedPayment,
} from "@/server/payments";
import { getClient } from "@/server/session";
import { holdSlot, loadAvailability, type HoldResult } from "@/server/visits";
import type { Availability } from "./availability";
import { findContactProblem, type BookedBy, type Contact } from "./contact";
import { parseSlotRequest } from "./slot-request";

const PAYMENT_ID = /^pi_\w{1,100}$/;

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

  return holdSlot(request);
}

export async function confirmBooking(visitId: unknown, contact: Contact): Promise<boolean> {
  if (!isUuid(visitId) || !isContact(contact)) return false;

  return confirmWithoutCard(visitId, await signedBy(contact));
}

export async function startCardPayment(
  visitId: unknown,
  contact: Contact,
): Promise<StartedPayment> {
  if (!isUuid(visitId) || !isContact(contact)) return { kind: "unpaid" };

  return startPayment(visitId, await signedBy(contact));
}

export async function finishCardPayment(paymentId: unknown): Promise<PaymentOutcome> {
  if (typeof paymentId !== "string" || !PAYMENT_ID.test(paymentId)) return { kind: "unpaid" };

  return settlePayment(paymentId);
}

type ReleasedSlot = { paid: boolean; availability: Availability };

export async function releaseSlot(salonId: unknown, visitId: unknown): Promise<ReleasedSlot> {
  if (!isShortText(salonId)) throw new Error("Wrong salon.");

  const { paid } = isUuid(visitId) ? await releaseUnpaid(visitId) : { paid: false };

  return { paid, availability: await loadAvailability(salonId) };
}
