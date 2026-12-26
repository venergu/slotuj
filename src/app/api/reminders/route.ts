import { refuseStranger } from "@/server/cron";
import { sendReminders } from "@/server/reminders";
import { forgetVisitors } from "@/server/visitor";
import { removePastWaits, tellWaiting } from "@/server/waitlist";

export async function GET(request: Request): Promise<Response> {
  const refusal = refuseStranger(request);

  if (refusal) return refusal;

  await Promise.all([removePastWaits(), forgetVisitors()]);

  return Response.json({ sent: await sendReminders(), freeSlots: await tellWaiting() });
}
