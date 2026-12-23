import { SERVICE_IDS, SERVICES, STAFF_IDS, type Service, type StaffId } from "@/data/salon";

export type CatalogService = Service & {
  id: string;
  staff: readonly StaffId[];
  online: boolean;
  pauseAfter: number;
};

export const DEMO_CATALOG: readonly CatalogService[] = [
  ...SERVICE_IDS.map((id) => ({
    ...SERVICES[id],
    id,
    staff: STAFF_IDS,
    online: true,
    pauseAfter: 0,
  })),
  {
    id: "homeVisit",
    name: "Strzyżenie w domu klienta",
    minutes: 90,
    price: 220,
    deposit: 0,
    staff: ["marta"],
    online: false,
    pauseAfter: 0,
  },
];

export type ServiceForm = {
  name: string;
  minutes: string;
  price: string;
  deposit: string;
  pauseAfter: number;
  staff: readonly StaffId[];
};

export type ParsedForm =
  | { ok: true; values: Omit<CatalogService, "id" | "online"> }
  | { ok: false; problem: string };

export const EMPTY_FORM: ServiceForm = {
  name: "",
  minutes: "",
  price: "",
  deposit: "",
  pauseAfter: 0,
  staff: STAFF_IDS,
};

export function toForm(service: CatalogService): ServiceForm {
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
  if (price === null) return { ok: false, problem: "Podaj cenę w pełnych złotych." };
  if (deposit === null) return { ok: false, problem: "Podaj zaliczkę w pełnych złotych." };
  if (deposit > price) return { ok: false, problem: "Zaliczka nie może być wyższa niż cena." };
  if (form.staff.length === 0) return { ok: false, problem: "Zaznacz, kto wykonuje usługę." };

  return {
    ok: true,
    values: { name, minutes, price, deposit, pauseAfter: form.pauseAfter, staff: form.staff },
  };
}
