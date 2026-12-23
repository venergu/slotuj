import type { Metadata } from "next";
import { ServicesScreen } from "@/features/services/services-screen";
import { loadPlan } from "@/server/salon";
import { requireOwner } from "@/server/session";

export const metadata: Metadata = { title: "Usługi" };

export default async function ServicesPage() {
  const { salonId } = await requireOwner();
  const { team, services } = await loadPlan(salonId);

  return <ServicesScreen team={team} services={services} />;
}
