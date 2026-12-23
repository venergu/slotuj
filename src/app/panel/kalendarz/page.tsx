import type { Metadata } from "next";
import { TODAY } from "@/data/salon";
import { CalendarScreen } from "@/features/calendar/calendar-screen";
import { parseIsoDate } from "@/lib/dates";
import { loadPlan } from "@/server/salon";
import { requireOwner } from "@/server/session";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Kalendarz" };

export default async function CalendarPage({ searchParams }: PageProps<"/panel/kalendarz">) {
  await requireOwner();

  const { dzien } = await searchParams;
  const [plan, visits] = await Promise.all([loadPlan(), loadVisits()]);

  return <CalendarScreen plan={plan} visits={visits} date={parseIsoDate(dzien) ?? TODAY} />;
}
