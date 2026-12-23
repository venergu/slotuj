import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { refundPayment } from "./stripe";
import { BOOKED } from "./visits";

export type CancelResult = "cancelled" | "gone" | "notRefunded";

type Cancelling = { visit: Prisma.VisitWhereInput & { id: string }; refund: boolean };

export async function cancelVisit({ visit, refund }: Cancelling): Promise<CancelResult> {
  const where = { ...visit, ...BOOKED, finishedAt: null };
  const found = await db.visit.findFirst({
    where,
    select: { depositPaid: true, paymentId: true },
  });

  if (!found) return "gone";

  const givesBack = refund && found.depositPaid;

  if (givesBack && found.paymentId) {
    try {
      await refundPayment(found.paymentId);
    } catch (error) {
      console.error("Refund failed", error instanceof Error ? error.message : error);

      return "notRefunded";
    }
  }

  const now = new Date();

  await db.visit.updateMany({
    where,
    data: { cancelledAt: now, refundedAt: givesBack ? now : null },
  });

  return "cancelled";
}
