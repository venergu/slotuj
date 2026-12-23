import type { Metadata } from "next";
import { io } from "next/cache";
import { CalendarScreen } from "@/features/calendar/calendar-screen";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Kalendarz" };

export default async function CalendarPage() {
  await io();

  return <CalendarScreen visits={await loadVisits()} />;
}
