import type { Metadata } from "next";
import { MyLeaveScreen } from "@/features/my-day/my-leave-screen";
import { clock } from "@/lib/clock";
import { loadLeaves } from "@/server/schedule";
import { requireEmployee } from "@/server/session";

export const metadata: Metadata = { title: "Mój urlop" };

export default async function MyLeavePage() {
  const { name, staffId } = await requireEmployee();

  return <MyLeaveScreen name={name} leaves={await loadLeaves(staffId)} today={clock().date} />;
}
