import { createHash, timingSafeEqual } from "node:crypto";

const hash = (text: string) => createHash("sha256").update(text).digest();

export function refuseStranger(request: Request): Response | null {
  const secret = process.env.CRON_SECRET?.trim();
  const given = request.headers.get("authorization") ?? "";

  if (!secret) return new Response("CRON_SECRET is not set", { status: 503 });
  if (timingSafeEqual(hash(given), hash(`Bearer ${secret}`))) return null;

  return new Response("Wrong secret", { status: 401 });
}
