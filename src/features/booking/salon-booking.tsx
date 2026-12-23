import { io } from "next/cache";
import { notFound } from "next/navigation";
import { canSendEmails, sendsRealEmails } from "@/server/email";
import { getClient } from "@/server/session";
import { publishableKey } from "@/server/stripe";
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

  const [availability, client] = await Promise.all([findAvailability(salonId), getClient()]);

  if (!availability) notFound();

  const guest = sendsRealEmails() ? NO_CONTACT : SAMPLE_CONTACT;

  return (
    <BookingFlow
      key={wantedServiceId}
      availability={availability}
      setup={{
        stripeKey: publishableKey(),
        signedIn: client !== null,
        emailsOn: canSendEmails(),
      }}
      contact={client ? { name: client.name, email: client.email } : guest}
      wantedServiceId={wantedServiceId}
      rivalWaiting={rivalWaiting}
    />
  );
}
