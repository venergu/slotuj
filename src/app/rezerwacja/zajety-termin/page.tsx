import type { Metadata } from "next";
import { io } from "next/cache";
import { BookingFlow } from "@/features/booking/booking-flow";
import { loadBusyTimes } from "@/server/visits";

export const metadata: Metadata = { title: "Rezerwacja: termin zajęty w tej samej chwili" };

export default async function LostRacePage() {
  await io();

  return <BookingFlow busy={await loadBusyTimes()} rivalWaiting />;
}
