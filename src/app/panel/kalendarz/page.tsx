import type { Metadata } from "next";
import { CalendarScreen } from "@/features/calendar/calendar-screen";
import { clock } from "@/lib/clock";
import { parseIsoDate, weekOf, workDayFrom } from "@/lib/dates";
import { loadPlan } from "@/server/salon";
import { requireOwner } from "@/server/session";
import { loadVisits } from "@/server/visits";
import { loadWaitingDays } from "@/server/waitlist";

export const metadata: Metadata = { title: "Kalendarz" };

export default async function CalendarPage({ searchParams }: PageProps<"/panel/kalendarz">) {
  const { salonId } = await requireOwner();

  const { dzien } = await searchParams;
  const now = clock();
  const date = parseIsoDate(dzien) ?? workDayFrom(now.date);
  const week = weekOf(date);
  const [plan, visits, waiting] = await Promise.all([
    loadPlan(salonId),
    loadVisits({ salonId, ...week }),
    loadWaitingDays(salonId, week),
  ]);

  return <CalendarScreen start={{ plan, visits, date, now }} waiting={waiting} />;
}
