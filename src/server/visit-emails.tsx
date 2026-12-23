import { CancelledEmail, type CancelledBy } from "@/emails/cancelled-email";
import { EmailDocument } from "@/emails/parts";
import { VisitEmail, type VisitEmailNews } from "@/emails/visit-email";
import type { Reservation } from "@/features/booking/availability";
import { isDayAhead } from "@/features/booking/change-rules";
import { describeSlot } from "@/features/booking/reservation-text";
import { clock } from "@/lib/clock";
import { toIsoDate } from "@/lib/dates";
import { siteUrl } from "@/lib/site";
import { db } from "./db";
import { sendEmail, sendLater, type Email } from "./email";
import { toSalonInfo } from "./salon";

export type VisitNews = VisitEmailNews | { cancelledBy: CancelledBy };

const SUBJECTS: Record<VisitEmailNews, string> = {
  booked: "Potwierdzenie",
  moved: "Nowy termin",
  reminder: "Jutro wizyta",
};

export async function findReservation(visitId: string) {
  const row = await db.visit.findFirst({
    where: { id: visitId, heldUntil: null },
    include: { service: true, staff: { include: { salon: true } } },
  });

  if (!row) return null;

  const reservation: Reservation = {
    salon: toSalonInfo(row.staff.salon),
    service: {
      id: row.serviceId,
      name: row.serviceName,
      minutes: row.endMinute - row.startMinute,
      price: row.price,
      deposit: row.depositPaid ? row.deposit : 0,
      pauseAfter: row.pauseAfter,
      staff: row.service.staff,
      online: row.service.online,
    },
    staffId: row.staffId,
    staffName: row.staff.name,
    slot: { date: toIsoDate(row.date), start: row.startMinute },
  };

  return { row, reservation };
}

export async function writeVisitEmail(
  visitId: string,
  news: VisitNews,
): Promise<Email | null> {
  const found = await findReservation(visitId);

  if (!found?.row.clientEmail) return null;

  const { row, reservation } = found;
  const to = found.row.clientEmail;
  const clientName = row.clientName ?? "";
  const when = describeSlot(reservation.slot);

  if (typeof news === "object") {
    const subject = `Odwołana wizyta: ${when}`;

    return {
      to,
      subject,
      body: (
        <EmailDocument title={subject}>
          <CancelledEmail
            reservation={reservation}
            clientName={clientName}
            by={news.cancelledBy}
            refunded={row.refundedAt !== null}
            salonUrl={siteUrl(`/salon/${reservation.salon.id}`)}
          />
        </EmailDocument>
      ),
    };
  }

  if (row.cancelledAt) return null;

  const subject = `${SUBJECTS[news]}: ${when}`;

  return {
    to,
    subject,
    body: (
      <EmailDocument title={subject}>
        <VisitEmail
          reservation={reservation}
          clientName={clientName}
          calendarUrl={siteUrl(`/api/visits/${visitId}/calendar`)}
          manageUrl={siteUrl(row.clientId ? "/konto" : "/rejestracja")}
          hasAccount={row.clientId !== null}
          canMove={isDayAhead(reservation.slot, clock())}
          news={news}
        />
      </EmailDocument>
    ),
  };
}

export function tellClient(visitId: string, news: VisitNews): void {
  sendLater(() => writeVisitEmail(visitId, news));
}

export async function sendCurrentTerm(salonId: string, visitId: string): Promise<boolean> {
  const isOurs = await db.visit.count({ where: { id: visitId, staff: { salonId } } });
  const email = isOurs > 0 ? await writeVisitEmail(visitId, "moved") : null;

  return email !== null && sendEmail(email);
}
