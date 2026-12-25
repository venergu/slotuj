import type { Metadata } from "next";
import { PanelReviews } from "@/features/reviews/panel-reviews";
import { loadPanelReviews } from "@/server/reviews";
import { requireOwner } from "@/server/session";

export const metadata: Metadata = { title: "Opinie klientów" };

export default async function ReviewsPage() {
  const { salonId, shared } = await requireOwner();

  return <PanelReviews reviews={await loadPanelReviews(salonId)} readyOnly={shared} />;
}
