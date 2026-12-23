import type { Metadata } from "next";
import { MyDayScreen } from "@/features/my-day/my-day-screen";
import { ownPlan } from "@/features/salon/plan";
import { clock } from "@/lib/clock";
import { loadPlan } from "@/server/salon";
import { requireEmployee } from "@/server/session";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Mój dzień" };

export default async function MyDayPage() {
  const { name, salonId, staffId } = await requireEmployee();
  const now = clock();
  const [plan, visits] = await Promise.all([
    loadPlan(salonId),
    loadVisits({ date: now.date, staffId }),
  ]);

  return (
    <MyDayScreen
      name={name}
      staffId={staffId}
      plan={ownPlan(plan, staffId)}
      visits={visits}
      now={now}
    />
  );
}
