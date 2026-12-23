import type { Metadata } from "next";
import { ScheduleScreen } from "@/features/schedule/schedule-screen";
import { requireOwner } from "@/server/session";

export const metadata: Metadata = { title: "Grafik pracowników" };

export default async function SchedulePage() {
  await requireOwner();

  return <ScheduleScreen />;
}
