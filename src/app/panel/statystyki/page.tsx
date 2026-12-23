import type { Metadata } from "next";
import { StatsScreen } from "@/features/stats/stats-screen";
import { requireOwner } from "@/server/session";

export const metadata: Metadata = { title: "Statystyki przychodów" };

export default async function StatsPage() {
  await requireOwner();

  return <StatsScreen />;
}
