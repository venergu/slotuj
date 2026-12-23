import { io } from "next/cache";
import { notFound } from "next/navigation";
import { getClient } from "@/server/session";
import { publishableKey } from "@/server/stripe";
import { findAvailability } from "@/server/visits";
import { BookingFlow } from "./booking-flow";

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

  return (
    <BookingFlow
      key={wantedServiceId}
      availability={availability}
      stripeKey={publishableKey()}
      contact={client && { name: client.name, email: client.email }}
      wantedServiceId={wantedServiceId}
      rivalWaiting={rivalWaiting}
    />
  );
}
