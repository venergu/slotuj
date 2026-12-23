import type { Metadata } from "next";
import { io } from "next/cache";
import { TODAY } from "@/data/salon";
import { MyDayScreen } from "@/features/my-day/my-day-screen";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Mój dzień" };

const EMPLOYEE = "kuba";

export default async function MyDayPage() {
  await io();

  const visits = await loadVisits({ date: TODAY, staffId: EMPLOYEE });

  return <MyDayScreen staffId={EMPLOYEE} visits={visits} />;
}
