export type StripeKeys = { secretKey: string; publishableKey: string };

type Environment = Record<string, string | undefined>;

export function readStripeKeys(env: Environment): StripeKeys | null {
  const secretKey = env.STRIPE_SECRET_KEY?.trim() ?? "";
  const publishableKey = env.STRIPE_PUBLISHABLE_KEY?.trim() ?? "";

  if (!secretKey && !publishableKey) return null;

  if (!/^(sk|rk)_test_/.test(secretKey) || !publishableKey.startsWith("pk_test_")) {
    throw new Error("Set both Stripe keys, and only the test ones: sk_test_ and pk_test_.");
  }

  return { secretKey, publishableKey };
}
