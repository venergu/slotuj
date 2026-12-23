import { normalizeEmail } from "@/features/booking/contact";
import { db } from "./db";

type Person = { id: string; email: string; emailVerified: boolean };

export async function claimVisits({ id, email, emailVerified }: Person): Promise<void> {
  if (!emailVerified) return;

  await db.visit.updateMany({
    where: { clientId: null, clientEmail: normalizeEmail(email), heldUntil: null },
    data: { clientId: id },
  });
}
