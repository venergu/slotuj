import type { Metadata } from "next";
import { ScheduleScreen } from "@/features/schedule/schedule-screen";
import { loadSchedule } from "@/server/schedule";
import { requireOwner } from "@/server/session";

export const metadata: Metadata = { title: "Grafik pracowników" };

export default async function SchedulePage() {
  const { salonId } = await requireOwner();

  return <ScheduleScreen schedule={await loadSchedule(salonId)} />;
}
