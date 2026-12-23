import type { Metadata } from "next";
import { TODAY } from "@/data/salon";
import { MyDayScreen } from "@/features/my-day/my-day-screen";
import { requireEmployee } from "@/server/session";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Mój dzień" };

export default async function MyDayPage() {
  const { staffId } = await requireEmployee();
  const visits = await loadVisits({ date: TODAY, staffId });

  return <MyDayScreen staffId={staffId} visits={visits} />;
}
