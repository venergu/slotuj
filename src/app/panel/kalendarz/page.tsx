import type { Metadata } from "next";
import { CalendarScreen } from "@/features/calendar/calendar-screen";
import { requireOwner } from "@/server/session";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Kalendarz" };

export default async function CalendarPage() {
  await requireOwner();

  return <CalendarScreen visits={await loadVisits()} />;
}
