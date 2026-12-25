import { normalizeEmail } from "@/features/booking/contact";
import { db } from "./db";

type Person = { id: string; email: string; emailVerified: boolean };

export async function claimVisits({ id, email, emailVerified }: Person): Promise<void> {
  if (!emailVerified) return;
  if ((await db.user.count({ where: { id, role: "client", shared: false } })) === 0) return;

  await db.visit.updateMany({
    where: { clientId: null, clientEmail: normalizeEmail(email), heldUntil: null },
    data: { clientId: id },
  });
}

export async function hasClientVisits(userId: string): Promise<boolean> {
  return (await db.visit.count({ where: { clientId: userId } })) > 0;
}
