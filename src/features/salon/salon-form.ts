import { isRecord, isShortText } from "@/lib/parse";
import { capitalize } from "@/lib/polish";
import { CATEGORIES } from "./category";
import type { SalonInfo } from "./plan";

export type SalonValues = Omit<SalonInfo, "id">;

export type Parsed<Values> = { ok: true; values: Values } | { ok: false; problem: string };

export const LONGEST_NAME = 60;
export const LONGEST_PLACE = 100;
export const LONGEST_ABOUT = 200;

export const EMPTY_SALON: SalonValues = {
  name: "",
  category: "barber",
  street: "",
  city: "",
  about: "",
};

function refuse(problem: string): { ok: false; problem: string } {
  return { ok: false, problem };
}

function tidy(input: unknown): string {
  return isShortText(input) ? input.trim().replace(/\s+/g, " ") : "";
}

export function parseSalon(input: unknown): Parsed<SalonValues> {
  if (!isRecord(input)) return refuse("Nie udało się zapisać danych salonu.");

  const category = CATEGORIES.find((known) => known === input.category);
  const name = tidy(input.name);
  const street = tidy(input.street);
  const city = capitalize(tidy(input.city));
  const about = tidy(input.about);

  if (!/\p{L}/u.test(name)) return refuse("Wpisz nazwę salonu.");
  if (name.length > LONGEST_NAME) return refuse("Nazwa może mieć najwyżej 60 znaków.");
  if (!category) return refuse("Wybierz, czym zajmuje się salon.");
  if (!street || street.length > LONGEST_PLACE) return refuse("Wpisz ulicę i numer.");
  if (!/\p{L}/u.test(city) || city.length > LONGEST_PLACE) return refuse("Wpisz miasto.");
  if (!isShortText(input.about)) return refuse("Opis może mieć najwyżej 200 znaków.");

  return { ok: true, values: { name, category, street, city, about } };
}
