import type { Metadata } from "next";
import { io } from "next/cache";
import { BookingFlow } from "@/features/booking/booking-flow";
import { getClient } from "@/server/session";
import { publishableKey } from "@/server/stripe";
import { loadAvailability } from "@/server/visits";

export const metadata: Metadata = { title: "Rezerwacja: termin zajęty w tej samej chwili" };

export default async function LostRacePage() {
  await io();

  const [availability, client] = await Promise.all([loadAvailability(), getClient()]);

  return (
    <BookingFlow
      availability={availability}
      stripeKey={publishableKey()}
      contact={client && { name: client.name, email: client.email }}
      rivalWaiting
    />
  );
}
