import type { Metadata } from "next";
import { TODAY } from "@/data/salon";
import { MyDayScreen } from "@/features/my-day/my-day-screen";
import { ownPlan } from "@/features/salon/plan";
import { loadPlan } from "@/server/salon";
import { requireEmployee } from "@/server/session";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Mój dzień" };

export default async function MyDayPage() {
  const { staffId } = await requireEmployee();
  const [plan, visits] = await Promise.all([loadPlan(), loadVisits({ date: TODAY, staffId })]);

  return <MyDayScreen staffId={staffId} plan={ownPlan(plan, staffId)} visits={visits} />;
}
