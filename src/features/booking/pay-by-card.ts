import { finishCardPayment, startCardPayment } from "./actions";
import type { Contact } from "./contact";

export type CardForm = {
  check: () => Promise<string | null>;
  confirm: (clientSecret: string, contact: Contact) => Promise<string | null>;
};

export type PayResult =
  | { kind: "paid" }
  | { kind: "refunded" }
  | { kind: "expired" }
  | { kind: "declined"; reason: string };

const NOT_YET = "Płatność jeszcze nie doszła. Spróbuj jeszcze raz.";

type CardPayment = { visitId: string; contact: Contact; card: CardForm };

export async function payByCard({ visitId, contact, card }: CardPayment): Promise<PayResult> {
  const mistake = await card.check();

  if (mistake) return { kind: "declined", reason: mistake };

  const started = await startCardPayment(visitId, contact);

  if (started.kind === "unpaid") return { kind: "declined", reason: NOT_YET };
  if (started.kind !== "ready") return started;

  const refusal = await card.confirm(started.clientSecret, contact);

  if (refusal) return { kind: "declined", reason: refusal };

  const outcome = await finishCardPayment(started.paymentId);

  return outcome.kind === "unpaid" ? { kind: "declined", reason: NOT_YET } : outcome;
}
