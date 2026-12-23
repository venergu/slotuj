import type { Metadata } from "next";
import { ScheduleScreen } from "@/features/schedule/schedule-screen";

export const metadata: Metadata = { title: "Grafik pracowników" };

export default function SchedulePage() {
  return <ScheduleScreen />;
}
