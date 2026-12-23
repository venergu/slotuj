import { settlePayment } from "@/server/payments";
import { readPaidEvent } from "@/server/stripe";

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");

  if (!secret) return new Response("Webhook is not configured", { status: 503 });
  if (!signature) return new Response("Missing signature", { status: 400 });

  let paymentId: string | null;

  try {
    paymentId = readPaidEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Wrong signature", { status: 400 });
  }

  if (paymentId) await settlePayment(paymentId);

  return new Response(null, { status: 204 });
}
