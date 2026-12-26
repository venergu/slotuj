import { normalizeEmail, type BookedBy } from "@/features/booking/contact";
import { db } from "./db";
import {
  cancelPayment,
  createPayment,
  findPayment,
  payWithTestCard,
  refundPayment,
  takesPayments,
  type Payment,
} from "./stripe";
import { tellClient } from "./visit-emails";
import { confirmHold, releaseHold } from "./visits";
import { updateWaitsAfter } from "./waitlist";

export type PaymentOutcome = { kind: "paid" } | { kind: "refunded" } | { kind: "unpaid" };

export type BookingOutcome = PaymentOutcome | { kind: "expired" };

type StartedPayment = { kind: "ready"; paymentId: string } | BookingOutcome;

async function settle({ id, visitId, status }: Payment): Promise<PaymentOutcome> {
  if (status !== "paid" || !visitId) return { kind: "unpaid" };

  const { count } = await db.visit.updateMany({
    where: { id: visitId, paymentId: id, heldUntil: { not: null } },
    data: { depositPaid: true, heldUntil: null },
  });

  if (count === 1) {
    tellClient(visitId, "booked");
    await updateWaitsAfter(visitId);

    return { kind: "paid" };
  }

  const alreadyBooked = await db.visit.count({
    where: { id: visitId, depositPaid: true, heldUntil: null },
  });

  if (alreadyBooked > 0) return { kind: "paid" };

  await refundPayment(id);

  return { kind: "refunded" };
}

export async function settlePayment(paymentId: string): Promise<PaymentOutcome> {
  return settle(await findPayment(paymentId));
}

export async function startPayment(
  visitId: string,
  { name, email, accountId }: BookedBy,
): Promise<StartedPayment> {
  const hold = { id: visitId, deposit: { gt: 0 }, heldUntil: { gt: new Date() } };
  const visit = await db.visit.findFirst({
    where: hold,
    select: { deposit: true, paymentId: true },
  });

  if (!visit) return { kind: "expired" };

  const payment = visit.paymentId
    ? await findPayment(visit.paymentId)
    : await createPayment(visitId, visit.deposit);

  const { count } = await db.visit.updateMany({
    where: hold,
    data: {
      clientName: name.trim(),
      clientEmail: normalizeEmail(email),
      clientId: accountId,
      paymentId: payment.id,
    },
  });

  if (payment.status === "paid") return settle(payment);

  if (count === 0) {
    await cancelPayment(payment.id);
    return { kind: "expired" };
  }

  return { kind: "ready", paymentId: payment.id };
}

async function payDeposit(visitId: string, client: BookedBy): Promise<BookingOutcome> {
  const started = await startPayment(visitId, client);

  return started.kind === "ready" ? settle(await payWithTestCard(started.paymentId)) : started;
}

export async function bookVisit(visitId: string, client: BookedBy): Promise<BookingOutcome> {
  if (takesPayments()) {
    const withDeposit = await db.visit.count({ where: { id: visitId, deposit: { gt: 0 } } });

    if (withDeposit > 0) return payDeposit(visitId, client);
  }

  if (!(await confirmHold(visitId, client))) return { kind: "expired" };

  tellClient(visitId, "booked");
  await updateWaitsAfter(visitId);

  return { kind: "paid" };
}

export async function releaseUnpaid(visitId: string): Promise<{ paid: boolean }> {
  const visit = await db.visit.findFirst({
    where: { id: visitId, heldUntil: { not: null } },
    select: { paymentId: true },
  });

  if (visit?.paymentId) {
    const payment = await cancelPayment(visit.paymentId);

    if (payment.status === "paid") return { paid: (await settle(payment)).kind === "paid" };
  }

  await releaseHold(visitId);

  return { paid: false };
}
