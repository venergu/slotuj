export type Contact = { name: string; email: string };
export type BookedBy = Contact & { accountId: string | null };

export const NO_CONTACT: Contact = { name: "", email: "" };
export const SAMPLE_CONTACT: Contact = { name: "Adam Nowak", email: "adam@example.com" };

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isEmail(email: string): boolean {
  return /^\S+@\S+\.\S+$/.test(email);
}

export function findContactProblem({ name, email }: Contact): string | null {
  if (!name.trim()) return "Wpisz imię i nazwisko, żebyśmy wiedzieli, kto przyjdzie.";
  if (!isEmail(email)) return "Sprawdź e-mail. Tam wyślemy potwierdzenie.";

  return null;
}
