import type { StaffId } from "@/data/salon";
import { isRecord, isShortText, isWholeNumber } from "@/lib/parse";
import type { Service } from "../salon/plan";

export type ServiceValues = Omit<Service, "id" | "online">;

export type ServiceForm = {
  name: string;
  minutes: string;
  price: string;
  deposit: string;
  pauseAfter: number;
  staff: readonly StaffId[];
};

export type ParsedForm = { ok: true; values: ServiceValues } | { ok: false; problem: string };

export const PAUSES: readonly number[] = [0, 5, 10, 15];
const LONGEST_SERVICE = 480;
const SMALLEST_CARD_PAYMENT = 2;

export function emptyForm(staff: readonly StaffId[]): ServiceForm {
  return { name: "", minutes: "", price: "", deposit: "", pauseAfter: 0, staff };
}

export function toForm(service: Service): ServiceForm {
  const { name, minutes, price, deposit, pauseAfter, staff } = service;

  return {
    name,
    minutes: String(minutes),
    price: String(price),
    deposit: String(deposit),
    pauseAfter,
    staff,
  };
}

function parseWholeNumber(text: string): number | null {
  const trimmed = text.trim();

  return /^\d{1,5}$/.test(trimmed) ? Number(trimmed) : null;
}

export function parseForm(form: ServiceForm): ParsedForm {
  const name = form.name.trim();
  const minutes = parseWholeNumber(form.minutes);
  const price = parseWholeNumber(form.price);
  const deposit = parseWholeNumber(form.deposit || "0");

  if (!name) return { ok: false, problem: "Wpisz nazwę usługi." };
  if (!minutes) return { ok: false, problem: "Podaj czas w minutach, na przykład 45." };
  if (minutes > LONGEST_SERVICE) return { ok: false, problem: "Usługa może trwać do 480 minut." };
  if (price === null) return { ok: false, problem: "Podaj cenę w pełnych złotych." };
  if (deposit === null) return { ok: false, problem: "Podaj zaliczkę w pełnych złotych." };
  if (deposit > 0 && deposit < SMALLEST_CARD_PAYMENT) {
    return { ok: false, problem: "Zaliczka może wynosić 0 albo co najmniej 2 zł." };
  }
  if (deposit > price) return { ok: false, problem: "Zaliczka nie może być wyższa niż cena." };
  if (form.staff.length === 0) return { ok: false, problem: "Zaznacz, kto wykonuje usługę." };

  return {
    ok: true,
    values: { name, minutes, price, deposit, pauseAfter: form.pauseAfter, staff: form.staff },
  };
}

export function readForm(input: unknown, team: readonly StaffId[]): ServiceForm | null {
  if (!isRecord(input)) return null;

  const { name, minutes, price, deposit, pauseAfter, staff } = input;

  if (!isShortText(name) || !isShortText(minutes) || !isShortText(price)) return null;
  if (!isShortText(deposit) || !isWholeNumber(pauseAfter) || !PAUSES.includes(pauseAfter)) {
    return null;
  }
  if (!Array.isArray(staff)) return null;

  return {
    name,
    minutes,
    price,
    deposit,
    pauseAfter,
    staff: team.filter((id) => staff.includes(id)),
  };
}
