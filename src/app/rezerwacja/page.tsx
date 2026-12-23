import type { Metadata } from "next";
import { BookingFlow } from "@/features/booking/booking-flow";

export const metadata: Metadata = { title: "Rezerwacja wizyty" };

export default function BookingPage() {
  return <BookingFlow />;
}
