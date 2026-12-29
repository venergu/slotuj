const LOCAL = "http://localhost:3000";

type Environment = Record<string, string | undefined>;

export function readSiteAddress(env: Environment): string {
  const chosen = env.BETTER_AUTH_URL?.trim();
  const onRender = env.RENDER_EXTERNAL_URL?.trim();

  return chosen || onRender || LOCAL;
}

export function siteUrl(path: string): string {
  return new URL(path, readSiteAddress(process.env)).href;
}
