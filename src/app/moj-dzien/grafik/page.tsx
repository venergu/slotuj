import type { Metadata } from "next";
import { MyShiftsScreen } from "@/features/my-day/my-shifts-screen";
import { loadPlan } from "@/server/salon";
import { requireEmployee } from "@/server/session";

export const metadata: Metadata = { title: "Mój grafik" };

export default async function MyShiftsPage() {
  const { name, salonId, staffId } = await requireEmployee();

  return <MyShiftsScreen name={name} staffId={staffId} plan={await loadPlan(salonId)} />;
}
