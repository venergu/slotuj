import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { SlotRequest } from "@/features/booking/availability";
import { toDate } from "@/lib/dates";
import { db } from "./db";
import { bookVisit, releaseUnpaid, settlePayment, startPayment } from "./payments";
import type { Payment } from "./stripe";
import { resetSalon, SALON_ID } from "./test-salon";
import { holdSlot, loadBusyTimes, loadVisits } from "./visits";

const stripe = vi.hoisted(() => ({
  payments: new Map<string, Payment & { amount: number }>(),
  refunds: [] as string[],
  isOn: true,
  cardWorks: true,
}));

vi.mock("./stripe", () => {
  function find(id: string) {
    const payment = stripe.payments.get(id);

    if (!payment) throw new Error(`No payment ${id}`);

    return payment;
  }

  return {
    takesPayments: () => stripe.isOn,
    payWithTestCard: async (id: string) => {
      const payment = find(id);

      if (stripe.cardWorks && payment.status === "open") {
        stripe.payments.set(id, { ...payment, status: "paid" });
      }

      return find(id);
    },
    findPayment: async (id: string) => find(id),
    refundPayment: async (id: string) => void stripe.refunds.push(id),
    createPayment: async (visitId: string, amount: number) => {
      const id = `pi_${visitId}`;
      const payment = { id, visitId, amount, status: "open" } as const;

      stripe.payments.set(id, payment);

      return payment;
    },
    cancelPayment: async (id: string) => {
      const payment = find(id);

      if (payment.status === "open") stripe.payments.set(id, { ...payment, status: "cancelled" });

      return find(id);
    },
  };
});

const REQUEST: SlotRequest = {
  salonId: SALON_ID,
  serviceId: "cut",
  staffChoice: "kuba",
  slot: { date: "2027-01-14", start: 870 },
};
const ADAM = { name: " Adam Nowak ", email: "adam@example.com", accountId: null };

async function hold() {
  const result = await holdSlot(REQUEST);

  if (result.kind !== "held") throw new Error("Expected the slot to be free");

  return result.visitId;
}

async function start() {
  const visitId = await hold();
  const started = await startPayment(visitId, ADAM);

  if (started.kind !== "ready") throw new Error("Expected the payment to start");

  return { visitId, paymentId: started.paymentId };
}

function chargeCard(id: string) {
  const payment = stripe.payments.get(id);

  if (payment) stripe.payments.set(id, { ...payment, status: "paid" });
}

async function runOut(visitId: string) {
  await db.visit.update({ where: { id: visitId }, data: { heldUntil: new Date(0) } });
}

beforeEach(async () => {
  stripe.payments.clear();
  stripe.refunds.length = 0;
  stripe.isOn = true;
  stripe.cardWorks = true;
  await resetSalon();
});

afterAll(async () => {
  await db.$disconnect();
});

describe("paying the deposit", () => {
  it("takes the amount from the saved visit and books it only after the money arrives", async () => {
    const { paymentId } = await start();

    expect(stripe.payments.get(paymentId)?.amount).toBe(20);
    expect(await settlePayment(paymentId)).toEqual({ kind: "unpaid" });
    expect(await loadVisits({ salonId: SALON_ID })).toEqual([]);

    chargeCard(paymentId);

    expect(await settlePayment(paymentId)).toEqual({ kind: "paid" });
    expect(await loadVisits({ salonId: SALON_ID })).toMatchObject([
      { client: "Adam Nowak", email: "adam@example.com", depositPaid: true },
    ]);
  });

  it("gives the same answer to the browser and the webhook", async () => {
    const { paymentId } = await start();

    chargeCard(paymentId);

    const answers = await Promise.all([settlePayment(paymentId), settlePayment(paymentId)]);

    expect(answers).toEqual([{ kind: "paid" }, { kind: "paid" }]);
    expect(stripe.refunds).toEqual([]);
  });

  it("uses one payment when the client tries again with corrected details", async () => {
    const { visitId, paymentId } = await start();
    const again = await startPayment(visitId, { name: "Ola", email: "ola@example.com", accountId: null });

    expect(again).toMatchObject({ kind: "ready", paymentId });
    expect(stripe.payments.size).toBe(1);
  });

  it("does not charge twice when the answer got lost on the way", async () => {
    const { visitId, paymentId } = await start();

    chargeCard(paymentId);

    expect(await startPayment(visitId, ADAM)).toEqual({ kind: "paid" });
  });
});

describe("losing the slot", () => {
  it("gives the money back when someone else already has the slot", async () => {
    const { visitId, paymentId } = await start();

    await runOut(visitId);
    await hold();
    chargeCard(paymentId);

    expect(await settlePayment(paymentId)).toEqual({ kind: "refunded" });
    expect(stripe.refunds).toEqual([paymentId]);
  });

  it("does not start a payment after the hold runs out", async () => {
    const visitId = await hold();

    await runOut(visitId);

    expect(await startPayment(visitId, ADAM)).toEqual({ kind: "expired" });
    expect(stripe.payments.size).toBe(0);
  });

  it("cancels the payment when the client changes the slot", async () => {
    const { visitId, paymentId } = await start();

    expect(await releaseUnpaid(visitId)).toEqual({ paid: false });
    expect(stripe.payments.get(paymentId)?.status).toBe("cancelled");
    expect(await loadBusyTimes(SALON_ID)).toEqual([]);
  });

  it("keeps the visit when the money arrived just before the time ran out", async () => {
    const { visitId, paymentId } = await start();

    chargeCard(paymentId);

    expect(await releaseUnpaid(visitId)).toEqual({ paid: true });
    expect(await loadVisits({ salonId: SALON_ID })).toHaveLength(1);
  });

  it("leaves payments from other sites alone", async () => {
    stripe.payments.set("pi_other", {
      id: "pi_other",
      visitId: null,
      status: "paid",
      amount: 20,
    });

    expect(await settlePayment("pi_other")).toEqual({ kind: "unpaid" });
    expect(stripe.refunds).toEqual([]);
  });
});

describe("booking a visit", () => {
  it("pays the deposit with the test card", async () => {
    const visitId = await hold();

    expect(await bookVisit(visitId, ADAM)).toEqual({ kind: "paid" });
    expect(stripe.payments.get(`pi_${visitId}`)).toMatchObject({ status: "paid", amount: 20 });
    expect(await loadVisits({ salonId: SALON_ID })).toMatchObject([
      { client: "Adam Nowak", depositPaid: true },
    ]);
  });

  it("does not book when the payment fails, and works on the next try", async () => {
    const visitId = await hold();

    stripe.cardWorks = false;
    expect(await bookVisit(visitId, ADAM)).toEqual({ kind: "unpaid" });
    expect(await loadVisits({ salonId: SALON_ID })).toEqual([]);

    stripe.cardWorks = true;
    expect(await bookVisit(visitId, ADAM)).toEqual({ kind: "paid" });
    expect(stripe.payments.size).toBe(1);
  });

  it("does not take money after the hold runs out", async () => {
    const visitId = await hold();

    await runOut(visitId);

    expect(await bookVisit(visitId, ADAM)).toEqual({ kind: "expired" });
    expect(stripe.payments.size).toBe(0);
  });

  it("skips Stripe for a service without a deposit", async () => {
    await db.service.update({ where: { id: "cut" }, data: { deposit: 0 } });

    expect(await bookVisit(await hold(), ADAM)).toEqual({ kind: "paid" });
    expect(stripe.payments.size).toBe(0);
  });

  it("works without a Stripe key", async () => {
    stripe.isOn = false;

    expect(await bookVisit(await hold(), ADAM)).toEqual({ kind: "paid" });
    expect(stripe.payments.size).toBe(0);
  });
});

describe("waiting for a slot", () => {
  it("ends when the deposit for that service and day is paid", async () => {
    await db.user.create({ data: { id: "ola", name: "Ola", email: "ola@example.com" } });
    await db.wait.createMany({
      data: (["2027-01-14", "2027-01-15"] as const).map((date) => ({
        clientId: "ola",
        serviceId: "cut",
        date: toDate(date),
        part: "any" as const,
      })),
    });

    await bookVisit(await hold(), { ...ADAM, accountId: "ola" });

    const left = await db.wait.findMany({ select: { date: true } });

    await db.user.delete({ where: { id: "ola" } });
    expect(left).toEqual([{ date: toDate("2027-01-15") }]);
  });
});
