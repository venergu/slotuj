import { buildOffer } from "@/features/booking/availability";
import { toCard, type SalonCard } from "@/features/catalogue/catalogue";
import { loadSalons } from "./salon";
import { loadBusyTimes } from "./visits";

export async function loadCatalogue(): Promise<SalonCard[]> {
  const [salons, busy] = await Promise.all([loadSalons(), loadBusyTimes()]);

  return salons.map(({ salon, plan }) => {
    const team = new Set(plan.team.map(({ id }) => id));

    return toCard({
      offer: buildOffer(salon, plan),
      busy: busy.filter(({ staffId }) => team.has(staffId)),
    });
  });
}
