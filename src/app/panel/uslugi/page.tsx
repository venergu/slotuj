import type { Metadata } from "next";
import { ServicesScreen } from "@/features/services/services-screen";
import { loadServices } from "@/server/salon";
import { requireOwner } from "@/server/session";

export const metadata: Metadata = { title: "Usługi" };

export default async function ServicesPage() {
  await requireOwner();

  return <ServicesScreen services={await loadServices()} />;
}
