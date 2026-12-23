import type { Metadata } from "next";
import { SalonBooking } from "@/features/booking/salon-booking";
import { findPublishedInfo } from "@/server/salon";

export async function generateMetadata({ params }: PageProps<"/salon/[salon]">): Promise<Metadata> {
  const salon = await findPublishedInfo((await params).salon);

  return salon ? { title: salon.name, description: salon.about } : { title: "Nie ma takiej strony" };
}

export default async function SalonPage({ params, searchParams }: PageProps<"/salon/[salon]">) {
  const [{ salon }, { usluga }] = await Promise.all([params, searchParams]);

  return (
    <SalonBooking
      salonId={salon}
      wantedServiceId={typeof usluga === "string" ? usluga : undefined}
    />
  );
}
