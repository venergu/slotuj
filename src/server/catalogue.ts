import { buildOffer } from "@/features/booking/availability";
import { toCard, type SalonCard } from "@/features/catalogue/catalogue";
import { clock } from "@/lib/clock";
import { loadRatings } from "./reviews";
import { loadPublishedSalons } from "./salon";
import { loadBusyTimes } from "./visits";

export async function loadCatalogue(): Promise<SalonCard[]> {
  const [salons, busy, ratings] = await Promise.all([
    loadPublishedSalons(),
    loadBusyTimes(),
    loadRatings(),
  ]);

  const now = clock();

  return salons.map(({ salon, plan }) => {
    const team = new Set(plan.team.map(({ id }) => id));

    return toCard(
      {
        offer: buildOffer(salon, plan, now),
        busy: busy.filter(({ staffId }) => team.has(staffId)),
      },
      ratings.get(salon.id),
    );
  });
}
