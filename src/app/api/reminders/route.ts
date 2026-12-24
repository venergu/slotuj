import { refuseStranger } from "@/server/cron";
import { sendReminders } from "@/server/reminders";

export async function GET(request: Request): Promise<Response> {
  return refuseStranger(request) ?? Response.json({ sent: await sendReminders() });
}
