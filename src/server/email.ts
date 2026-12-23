import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { after } from "next/server";
import type { ReactElement } from "react";
import { isMadeUp, readEmailSettings, type EmailSettings } from "@/lib/email-settings";

export type Email = { to: string; subject: string; body: ReactElement };

type ReadyEmail = { id: string; to: string; subject: string; html: string };
type ResendSettings = Extract<EmailSettings, { kind: "resend" }>;

const RESEND_URL = "https://api.resend.com/emails";
const ATTEMPTS = 3;
const FIRST_PAUSE = 1000;
const TIMEOUT = 10_000;
const TOO_MANY_REQUESTS = 429;

export function canSendEmails(): boolean {
  return readEmailSettings(process.env) !== null;
}

export function sendsRealEmails(): boolean {
  return readEmailSettings(process.env)?.kind === "resend";
}

async function render(body: ReactElement): Promise<string> {
  const { renderToStaticMarkup } = await import("react-dom/server");

  return `<!DOCTYPE html>${renderToStaticMarkup(body)}`;
}

async function saveToFolder(folder: string, { id, to, subject, html }: ReadyEmail) {
  const file = path.resolve(folder, `${Date.now()}-${id}.html`);

  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);

  console.log(`Email to ${to}, "${subject}": ${file}`);
}

async function postToResend(settings: ResendSettings, { id, to, subject, html }: ReadyEmail) {
  return fetch(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": id,
      "User-Agent": "okienko/1.0",
    },
    body: JSON.stringify({ from: settings.from, to: [to], subject, html }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
}

async function sendWithResend(settings: ResendSettings, email: ReadyEmail): Promise<void> {
  let problem = "";

  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, FIRST_PAUSE * 2 ** (attempt - 1)));
    }

    try {
      const response = await postToResend(settings, email);

      if (response.ok) return;

      problem = `${response.status} ${await response.text()}`;

      if (response.status < 500 && response.status !== TOO_MANY_REQUESTS) break;
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error);
    }
  }

  throw new Error(problem);
}

export async function sendEmail({ to, subject, body }: Email): Promise<boolean> {
  const settings = readEmailSettings(process.env);

  if (!settings) return false;
  if (settings.kind === "resend" && isMadeUp(to)) return false;

  try {
    const email = { id: crypto.randomUUID(), to, subject, html: await render(body) };

    if (settings.kind === "folder") await saveToFolder(settings.folder, email);
    else await sendWithResend(settings, email);

    return true;
  } catch (error) {
    console.error("Email failed:", error instanceof Error ? error.message : error);

    return false;
  }
}

export function sendLater(prepare: () => Promise<Email | null>): void {
  if (!canSendEmails()) return;

  after(async () => {
    const email = await prepare();

    if (email) await sendEmail(email);
  });
}
