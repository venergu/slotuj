import { io } from "next/cache";
import { notFound } from "next/navigation";
import { canSendEmails, sendsRealEmails } from "@/server/email";
import { loadSalonReviews } from "@/server/reviews";
import { getClient, type Client } from "@/server/session";
import { findAvailability } from "@/server/visits";
import { BookingFlow } from "./booking-flow";
import type { WantedSlot } from "./availability";
import type { WaitNews } from "../waitlist/wait-panel";
import { NO_CONTACT, SAMPLE_CONTACT } from "./contact";

type SalonBookingProps = {
  salonId: string;
  wantedServiceId?: string;
  readWantedSlot?: () => WantedSlot | undefined;
  rivalWaiting?: boolean;
};

function waitNewsFor(client: Client | null): WaitNews {
  if (!client) return "guest";

  return client.emailVerified && !client.shared && canSendEmails() ? "email" : "account";
}

export async function SalonBooking(props: SalonBookingProps) {
  const { salonId, wantedServiceId, readWantedSlot, rivalWaiting } = props;

  await io();

  const [availability, client, reviews] = await Promise.all([
    findAvailability(salonId),
    getClient(),
    loadSalonReviews(salonId),
  ]);

  if (!availability) notFound();

  const wantedSlot = readWantedSlot?.();
  const guest = sendsRealEmails() ? NO_CONTACT : SAMPLE_CONTACT;

  return (
    <BookingFlow
      key={[wantedServiceId, wantedSlot?.slot.date, wantedSlot?.slot.start].join()}
      availability={availability}
      reviews={reviews}
      setup={{ signedIn: client !== null, emailsOn: canSendEmails(), waitNews: waitNewsFor(client) }}
      contact={client ? { name: client.name, email: client.email } : guest}
      wantedServiceId={wantedServiceId}
      wantedSlot={wantedSlot}
      rivalWaiting={rivalWaiting}
    />
  );
}
