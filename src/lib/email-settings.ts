export type EmailSettings =
  | { kind: "resend"; apiKey: string; from: string }
  | { kind: "folder"; folder: string };

type Environment = Record<string, string | undefined>;

const MADE_UP_ADDRESS = /[@.](example\.(com|net|org)|example|invalid|localhost|test)$/i;
const RESEND_TEST_SENDER = "Okienko <onboarding@resend.dev>";

export function isMadeUp(address: string): boolean {
  return MADE_UP_ADDRESS.test(address);
}

export function readEmailSettings(env: Environment): EmailSettings | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const folder = env.EMAIL_FOLDER?.trim();

  if (apiKey) return { kind: "resend", apiKey, from: env.EMAIL_FROM?.trim() || RESEND_TEST_SENDER };

  return folder ? { kind: "folder", folder } : null;
}
