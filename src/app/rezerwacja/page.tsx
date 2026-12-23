import type { Metadata } from "next";
import { io } from "next/cache";
import { BookingFlow } from "@/features/booking/booking-flow";
import { publishableKey } from "@/server/stripe";
import { loadAvailability } from "@/server/visits";

export const metadata: Metadata = { title: "Rezerwacja wizyty" };

export default async function BookingPage() {
  await io();

  return <BookingFlow availability={await loadAvailability()} stripeKey={publishableKey()} />;
}
