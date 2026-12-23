import type { Metadata } from "next";
import { currentTeam } from "@/features/salon/plan";
import { ServicesScreen } from "@/features/services/services-screen";
import { loadPlan } from "@/server/salon";
import { requireOwner } from "@/server/session";

export const metadata: Metadata = { title: "Usługi" };

export default async function ServicesPage() {
  const { salonId } = await requireOwner();
  const plan = await loadPlan(salonId);

  return <ServicesScreen team={currentTeam(plan)} services={plan.services} />;
}
