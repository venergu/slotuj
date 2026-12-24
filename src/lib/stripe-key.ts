type Environment = Record<string, string | undefined>;

export function readStripeKey(env: Environment): string | null {
  const key = env.STRIPE_SECRET_KEY?.trim();

  if (!key) return null;
  if (!/^(sk|rk)_test_/.test(key)) {
    throw new Error("STRIPE_SECRET_KEY must be a test key, starting with sk_test_ or rk_test_.");
  }

  return key;
}
