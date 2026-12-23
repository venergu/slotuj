import type { Metadata } from "next";
import { io } from "next/cache";
import { BookingFlow } from "@/features/booking/booking-flow";
import { loadBusyTimes } from "@/server/visits";

export const metadata: Metadata = { title: "Rezerwacja wizyty" };

export default async function BookingPage() {
  await io();

  return <BookingFlow busy={await loadBusyTimes()} />;
}
