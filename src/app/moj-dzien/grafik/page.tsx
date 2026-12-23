import type { Metadata } from "next";
import { MyShiftsScreen } from "@/features/my-day/my-shifts-screen";
import { clock } from "@/lib/clock";
import { loadPlan } from "@/server/salon";
import { requireEmployee } from "@/server/session";

export const metadata: Metadata = { title: "Mój grafik" };

export default async function MyShiftsPage() {
  const { name, salonId, staffId } = await requireEmployee();
  const plan = await loadPlan(salonId);

  return <MyShiftsScreen name={name} staffId={staffId} plan={plan} today={clock().date} />;
}
