type Forms = { one: string; few: string; many: string };

export function plural(count: number, { one, few, many }: Forms): string {
  if (count === 1) return one;

  const lastDigit = count % 10;
  const lastTwo = count % 100;
  const isTeen = lastTwo >= 12 && lastTwo <= 14;

  return lastDigit >= 2 && lastDigit <= 4 && !isTeen ? few : many;
}

export function countVisits(count: number): string {
  return `${count} ${plural(count, { one: "wizyta", few: "wizyty", many: "wizyt" })}`;
}

export function countHours(count: number): string {
  return `${count} ${plural(count, { one: "godzina", few: "godziny", many: "godzin" })}`;
}

export function countPeople(count: number): string {
  return `${count} ${plural(count, { one: "osoba", few: "osoby", many: "osób" })}`;
}

export function countSalons(count: number): string {
  return `${count} ${plural(count, { one: "salon", few: "salony", many: "salonów" })}`;
}

export function countOpinions(count: number): string {
  return `${count} ${plural(count, { one: "opinia", few: "opinie", many: "opinii" })}`;
}

export function formatAmount(amount: number): string {
  return String(amount).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
}

export function simplify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("ł", "l")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim();
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
