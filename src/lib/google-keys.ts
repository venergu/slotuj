export type GoogleKeys = { clientId: string; clientSecret: string };

type Environment = Record<string, string | undefined>;

export function readGoogleKeys(env: Environment): GoogleKeys | null {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();

  return clientId && clientSecret ? { clientId, clientSecret } : null;
}
