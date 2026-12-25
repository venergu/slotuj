import { io } from "next/cache";
import { notFound } from "next/navigation";
import { canSendEmails, sendsRealEmails } from "@/server/email";
import { loadSalonReviews } from "@/server/reviews";
import { getClient } from "@/server/session";
import { findAvailability } from "@/server/visits";
import { BookingFlow } from "./booking-flow";
import { NO_CONTACT, SAMPLE_CONTACT } from "./contact";

type SalonBookingProps = {
  salonId: string;
  wantedServiceId?: string;
  rivalWaiting?: boolean;
};

export async function SalonBooking(props: SalonBookingProps) {
  const { salonId, wantedServiceId, rivalWaiting } = props;

  await io();

  const [availability, client, reviews] = await Promise.all([
    findAvailability(salonId),
    getClient(),
    loadSalonReviews(salonId),
  ]);

  if (!availability) notFound();

  const guest = sendsRealEmails() ? NO_CONTACT : SAMPLE_CONTACT;

  return (
    <BookingFlow
      key={wantedServiceId}
      availability={availability}
      reviews={reviews}
      setup={{ signedIn: client !== null, emailsOn: canSendEmails() }}
      contact={client ? { name: client.name, email: client.email } : guest}
      wantedServiceId={wantedServiceId}
      rivalWaiting={rivalWaiting}
    />
  );
}
