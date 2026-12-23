import Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { readPaidEvent } from "./stripe";

const SECRET = "whsec_example";

function signed(type: string, secret = SECRET) {
  const body = JSON.stringify({ object: "event", type, data: { object: { id: "pi_1" } } });
  const signature = Stripe.webhooks.generateTestHeaderString({ payload: body, secret });

  return { body, signature };
}

describe("readPaidEvent", () => {
  it("reads the payment from a signed event", () => {
    const { body, signature } = signed("payment_intent.succeeded");

    expect(readPaidEvent(body, signature, SECRET)).toBe("pi_1");
  });

  it("ignores other events", () => {
    const { body, signature } = signed("payment_intent.created");

    expect(readPaidEvent(body, signature, SECRET)).toBeNull();
  });

  it("refuses a changed body and a wrong secret", () => {
    const { body, signature } = signed("payment_intent.succeeded");
    const forged = signed("payment_intent.succeeded", "whsec_other");

    expect(() => readPaidEvent(body.replace("pi_1", "pi_2"), signature, SECRET)).toThrow();
    expect(() => readPaidEvent(forged.body, forged.signature, SECRET)).toThrow();
  });
});
