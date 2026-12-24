import Stripe from "stripe";
import { readSiteAddress } from "@/lib/site";
import { readStripeKey } from "@/lib/stripe-key";

export type Payment = {
  id: string;
  visitId: string | null;
  status: "paid" | "open" | "cancelled";
};

const CURRENCY = "pln";
const GROSZE_IN_ZLOTY = 100;
const TEST_CARD = "pm_card_visa";
const ALREADY_REFUNDED = "charge_already_refunded";

const thisSite = () => readSiteAddress(process.env);

export function takesPayments(): boolean {
  return readStripeKey(process.env) !== null;
}

function connect(): Stripe {
  const key = readStripeKey(process.env);

  if (!key) throw new Error("The Stripe key is not set.");

  return new Stripe(key);
}

function toPayment({ id, status, metadata }: Stripe.PaymentIntent): Payment {
  const isOurs = metadata.site === thisSite();

  return {
    id,
    visitId: (isOurs && metadata.visitId) || null,
    status: status === "succeeded" ? "paid" : status === "canceled" ? "cancelled" : "open",
  };
}

export async function createPayment(visitId: string, deposit: number): Promise<Payment> {
  const intent = await connect().paymentIntents.create(
    {
      amount: deposit * GROSZE_IN_ZLOTY,
      currency: CURRENCY,
      allowed_payment_method_types: ["card"],
      metadata: { visitId, site: thisSite() },
    },
    { idempotencyKey: `visit-${visitId}` },
  );

  return toPayment(intent);
}

export async function findPayment(id: string): Promise<Payment> {
  return toPayment(await connect().paymentIntents.retrieve(id));
}

async function changePayment(
  id: string,
  change: (stripe: Stripe) => Promise<Stripe.PaymentIntent>,
): Promise<Payment> {
  try {
    return toPayment(await change(connect()));
  } catch (error) {
    if (error instanceof Stripe.errors.StripeInvalidRequestError) return findPayment(id);

    throw error;
  }
}

export async function payWithTestCard(id: string): Promise<Payment> {
  return changePayment(id, (stripe) =>
    stripe.paymentIntents.confirm(id, { payment_method: TEST_CARD }),
  );
}

export async function cancelPayment(id: string): Promise<Payment> {
  return changePayment(id, (stripe) => stripe.paymentIntents.cancel(id));
}

export async function refundPayment(id: string): Promise<void> {
  try {
    await connect().refunds.create({ payment_intent: id }, { idempotencyKey: `refund-${id}` });
  } catch (error) {
    if (error instanceof Stripe.errors.StripeError && error.code === ALREADY_REFUNDED) return;

    throw error;
  }
}

export function readPaidEvent(body: string, signature: string, secret: string): string | null {
  const event = Stripe.webhooks.constructEvent(body, signature, secret);

  return event.type === "payment_intent.succeeded" ? event.data.object.id : null;
}
