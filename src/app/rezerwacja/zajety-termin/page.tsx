import type { Metadata } from "next";
import { BookingFlow } from "@/features/booking/booking-flow";

export const metadata: Metadata = { title: "Rezerwacja: termin zajęty w tej samej chwili" };

export default function LostRacePage() {
  return <BookingFlow rivalWaiting />;
}
