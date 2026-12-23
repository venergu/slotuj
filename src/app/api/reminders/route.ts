import { createHash, timingSafeEqual } from "node:crypto";
import { sendReminders } from "@/server/reminders";

const hash = (text: string) => createHash("sha256").update(text).digest();

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET?.trim();
  const given = request.headers.get("authorization") ?? "";

  if (!secret) return new Response("Reminders are not configured", { status: 503 });
  if (!timingSafeEqual(hash(given), hash(`Bearer ${secret}`))) {
    return new Response("Wrong secret", { status: 401 });
  }

  return Response.json({ sent: await sendReminders() });
}
