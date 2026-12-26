import type { CancelledBy } from "@/emails/cancelled-email";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { refundPayment } from "./stripe";
import { tellClient } from "./visit-emails";
import { BOOKED } from "./visits";
import { tellWaitingLater } from "./waitlist";

export type CancelResult = "cancelled" | "gone" | "notRefunded";

type Cancelling = { visit: Prisma.VisitWhereInput & { id: string }; refund: boolean; by: CancelledBy };

export async function cancelVisit({ visit, refund, by }: Cancelling): Promise<CancelResult> {
  const where = { ...visit, ...BOOKED, finishedAt: null };
  const found = await db.visit.findFirst({
    where,
    select: { depositPaid: true, paymentId: true, staff: { select: { salonId: true } } },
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

  const { count } = await db.visit.updateMany({
    where,
    data: { cancelledAt: now, refundedAt: givesBack ? now : null },
  });

  if (count === 1) {
    tellClient(visit.id, { cancelledBy: by });
    tellWaitingLater(found.staff.salonId);
  }

  return "cancelled";
}
