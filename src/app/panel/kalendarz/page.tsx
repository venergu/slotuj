import type { Metadata } from "next";
import { TODAY } from "@/data/salon";
import { CalendarScreen } from "@/features/calendar/calendar-screen";
import { parseIsoDate, weekOf } from "@/lib/dates";
import { loadPlan } from "@/server/salon";
import { requireOwner } from "@/server/session";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Kalendarz" };

export default async function CalendarPage({ searchParams }: PageProps<"/panel/kalendarz">) {
  const { salonId } = await requireOwner();

  const { dzien } = await searchParams;
  const date = parseIsoDate(dzien) ?? TODAY;
  const [plan, visits] = await Promise.all([
    loadPlan(salonId),
    loadVisits({ salonId, ...weekOf(date) }),
  ]);

  return <CalendarScreen plan={plan} visits={visits} date={date} />;
}
