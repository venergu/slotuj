import type { Metadata } from "next";
import { io } from "next/cache";
import { MyDayScreen } from "@/features/my-day/my-day-screen";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Mój dzień" };

export default async function MyDayPage() {
  await io();

  return <MyDayScreen visits={await loadVisits()} />;
}
