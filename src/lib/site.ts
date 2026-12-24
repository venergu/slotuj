const LOCAL = "http://localhost:3000";

type Environment = Record<string, string | undefined>;

export function readSiteAddress(env: Environment): string {
  const chosen = env.BETTER_AUTH_URL?.trim();
  const onVercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();

  if (chosen) return chosen;

  return onVercel ? `https://${onVercel}` : LOCAL;
}

export function siteUrl(path: string): string {
  return new URL(path, readSiteAddress(process.env)).href;
}
