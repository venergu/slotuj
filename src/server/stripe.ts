import Stripe from "stripe";
import { readSiteAddress } from "@/lib/site";
import { readStripeKeys } from "@/lib/stripe-keys";

export type Payment = {
  id: string;
  visitId: string | null;
  status: "paid" | "open" | "cancelled";
  clientSecret: string | null;
};

const CURRENCY = "pln";
const GROSZE_IN_ZLOTY = 100;
const ALREADY_REFUNDED = "charge_already_refunded";

const thisSite = () => readSiteAddress(process.env);

export function publishableKey(): string | null {
  return readStripeKeys(process.env)?.publishableKey ?? null;
}

function connect(): Stripe {
  const keys = readStripeKeys(process.env);

  if (!keys) throw new Error("Stripe keys are not set.");

  return new Stripe(keys.secretKey);
}

function toPayment({ id, status, metadata, client_secret }: Stripe.PaymentIntent): Payment {
  const isOurs = metadata.site === thisSite();

  return {
    id,
    visitId: (isOurs && metadata.visitId) || null,
    status: status === "succeeded" ? "paid" : status === "canceled" ? "cancelled" : "open",
    clientSecret: client_secret,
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

export async function cancelPayment(id: string): Promise<Payment> {
  try {
    return toPayment(await connect().paymentIntents.cancel(id));
  } catch (error) {
    if (error instanceof Stripe.errors.StripeInvalidRequestError) return findPayment(id);

    throw error;
  }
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
