import type { IsoDate } from "@/lib/dates";
import { simplify } from "@/lib/polish";
import type { TimeRange } from "@/lib/time";
import { freeSlots, type Availability, type Offer, type Slot } from "../booking/availability";
import type { Rating } from "../reviews/review";
import type { Category } from "../salon/category";
import type { SalonInfo, Service } from "../salon/plan";

export type OfferedService = Pick<Service, "id" | "name" | "price"> & { nearest: Slot | null };

export type SalonCard = {
  salon: SalonInfo;
  rating: Rating | null;
  services: readonly OfferedService[];
  windows: readonly (readonly boolean[])[];
};

export type CatalogueFilter = {
  text: string;
  category: Category | "all";
  city: string;
};

export type FoundSalon = {
  card: SalonCard;
  services: readonly OfferedService[];
  first: OfferedService | null;
  asked: OfferedService | null;
};

export const EVERYWHERE = "";

const WINDOW_ROWS = 4;

function compareSlots(a: Slot, b: Slot): number {
  return a.date === b.date ? a.start - b.start : a.date.localeCompare(b.date);
}

function compareNearest(a: Slot | null, b: Slot | null): number {
  if (a && b) return compareSlots(a, b);

  return Number(b !== null) - Number(a !== null);
}

function rowOf(start: number, frame: TimeRange): number {
  const part = (start - frame.start) / (frame.end - frame.start);

  return Math.min(WINDOW_ROWS - 1, Math.floor(part * WINDOW_ROWS));
}

function toWindows(slots: readonly Slot[], { frame, days }: Pick<Offer, "frame" | "days">): boolean[][] {
  const isLit = (date: IsoDate, row: number) =>
    slots.some((slot) => slot.date === date && rowOf(slot.start, frame) === row);

  return Array.from({ length: WINDOW_ROWS }, (_, row) =>
    days.map((date) => isLit(date, row)),
  );
}

export function toCard(availability: Availability, rating: Rating | null = null): SalonCard {
  const { salon, services } = availability.offer;
  const offered = services.map((service) => ({
    service,
    slots: freeSlots({ ...availability, service, staffChoice: "any" }),
  }));

  return {
    salon,
    rating,
    services: offered.map(({ service: { id, name, price }, slots }) => ({
      id,
      name,
      price,
      nearest: slots[0] ?? null,
    })),
    windows: toWindows(
      offered.flatMap(({ slots }) => slots),
      availability.offer,
    ),
  };
}

function mentions(text: string, query: string): boolean {
  const simple = simplify(text);

  return simplify(query)
    .split(/\s+/)
    .every((word) => simple.includes(word));
}

function placeOf({ name, street, city }: SalonInfo): string {
  return `${name} ${street} ${city}`;
}

function toFound(card: SalonCard, text: string): FoundSalon {
  const matching = card.services.filter(({ name }) => mentions(name, text));
  const services = matching.length > 0 ? matching : card.services;
  const [first = null] = [...services].sort((a, b) => compareNearest(a.nearest, b.nearest));
  const foundByPlace = card.services.length > 1 && mentions(placeOf(card.salon), text);
  const asked = services.length === 1 && !foundByPlace ? first : null;

  return { card, services, first, asked };
}

export function searchCards(
  cards: readonly SalonCard[],
  { text, category, city }: CatalogueFilter,
): FoundSalon[] {
  return cards
    .filter(({ salon, services }) => {
      if (category !== "all" && salon.category !== category) return false;
      if (city !== EVERYWHERE && salon.city !== city) return false;

      return mentions(placeOf(salon), text) || services.some(({ name }) => mentions(name, text));
    })
    .map((card) => toFound(card, text))
    .sort((a, b) => compareNearest(a.first?.nearest ?? null, b.first?.nearest ?? null));
}

export function citiesOf(cards: readonly SalonCard[]): string[] {
  const cities = new Set(cards.map(({ salon }) => salon.city));

  return [...cities].sort((a, b) => a.localeCompare(b, "pl"));
}
