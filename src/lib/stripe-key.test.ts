import { describe, expect, it } from "vitest";
import { readStripeKey } from "./stripe-key";

describe("readStripeKey", () => {
  it("turns Stripe off when the key is empty", () => {
    expect(readStripeKey({})).toBeNull();
    expect(readStripeKey({ STRIPE_SECRET_KEY: " " })).toBeNull();
  });

  it.each(["sk_test_a", "rk_test_a"])("accepts the test key %j", (key) => {
    expect(readStripeKey({ STRIPE_SECRET_KEY: key })).toBe(key);
  });

  it.each(["sk_live_a", "rk_live_a", "pk_test_a", "cokolwiek"])("refuses %j", (key) => {
    expect(() => readStripeKey({ STRIPE_SECRET_KEY: key })).toThrow("must be a test key");
  });
});
