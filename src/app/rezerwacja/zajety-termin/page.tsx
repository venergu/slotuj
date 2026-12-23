import type { Metadata } from "next";
import { io } from "next/cache";
import { BookingFlow } from "@/features/booking/booking-flow";
import { publishableKey } from "@/server/stripe";
import { loadAvailability } from "@/server/visits";

export const metadata: Metadata = { title: "Rezerwacja: termin zajęty w tej samej chwili" };

export default async function LostRacePage() {
  await io();

  const availability = await loadAvailability();

  return <BookingFlow availability={availability} stripeKey={publishableKey()} rivalWaiting />;
}
