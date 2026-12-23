import type { Metadata } from "next";
import { SalonBooking } from "@/features/booking/salon-booking";

export const metadata: Metadata = { title: "Rezerwacja: termin zajęty w tej samej chwili" };

export default async function LostRacePage({
  params,
}: PageProps<"/salon/[salon]/zajety-termin">) {
  return <SalonBooking salonId={(await params).salon} rivalWaiting />;
}
