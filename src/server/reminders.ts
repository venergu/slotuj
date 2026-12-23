import { clock } from "@/lib/clock";
import { addDays, toDate } from "@/lib/dates";
import { db } from "./db";
import { canSendEmails, sendEmail } from "./email";
import { writeVisitEmail } from "./visit-emails";
import { BOOKED } from "./visits";

async function remind(id: string): Promise<boolean> {
  const { count } = await db.visit.updateMany({
    where: { id, ...BOOKED, remindedAt: null },
    data: { remindedAt: new Date() },
  });

  if (count === 0) return false;

  const email = await writeVisitEmail(id, "reminder");

  if (email && (await sendEmail(email))) return true;

  await db.visit.updateMany({ where: { id }, data: { remindedAt: null } });

  return false;
}

export async function sendReminders(): Promise<number> {
  if (!canSendEmails()) return 0;

  const visits = await db.visit.findMany({
    where: {
      ...BOOKED,
      date: toDate(addDays(clock().date, 1)),
      clientEmail: { not: null },
      finishedAt: null,
      remindedAt: null,
    },
    select: { id: true },
    orderBy: { startMinute: "asc" },
  });
  let sent = 0;

  for (const { id } of visits) if (await remind(id)) sent += 1;

  return sent;
}
