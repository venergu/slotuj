import type { Metadata } from "next";
import { MyLeaveScreen } from "@/features/my-day/my-leave-screen";
import { loadLeaves } from "@/server/schedule";
import { requireEmployee } from "@/server/session";

export const metadata: Metadata = { title: "Mój urlop" };

export default async function MyLeavePage() {
  const { staffId } = await requireEmployee();

  return <MyLeaveScreen staffId={staffId} leaves={await loadLeaves(staffId)} />;
}
