import type { Metadata } from "next";
import { MyDayScreen } from "@/features/my-day/my-day-screen";

export const metadata: Metadata = { title: "Mój dzień" };

export default function MyDayPage() {
  return <MyDayScreen />;
}
