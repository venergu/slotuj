import { describe, expect, it } from "vitest";
import { readStripeKeys } from "./stripe-keys";

describe("readStripeKeys", () => {
  it("turns Stripe off when both keys are empty", () => {
    expect(readStripeKeys({})).toBeNull();
    expect(readStripeKeys({ STRIPE_SECRET_KEY: "", STRIPE_PUBLISHABLE_KEY: " " })).toBeNull();
  });

  it("accepts a pair of test keys", () => {
    expect(
      readStripeKeys({ STRIPE_SECRET_KEY: "sk_test_a", STRIPE_PUBLISHABLE_KEY: "pk_test_b" }),
    ).toEqual({ secretKey: "sk_test_a", publishableKey: "pk_test_b" });
  });

  it.each([
    ["sk_test_a", ""],
    ["", "pk_test_b"],
    ["pk_test_b", "sk_test_a"],
    ["sk_live_a", "pk_live_b"],
    ["sk_test_a", "pk_live_b"],
  ])("refuses %j with %j", (secret, publishable) => {
    expect(() =>
      readStripeKeys({ STRIPE_SECRET_KEY: secret, STRIPE_PUBLISHABLE_KEY: publishable }),
    ).toThrow("only the test ones");
  });
});
