export type Contact = { name: string; email: string };
export type BookedBy = Contact & { accountId: string | null };

export function findContactProblem({ name, email }: Contact): string | null {
  if (!name.trim()) return "Wpisz imię i nazwisko, żebyśmy wiedzieli, kto przyjdzie.";
  if (!/^\S+@\S+\.\S+$/.test(email)) return "Sprawdź e-mail. Tam wyślemy potwierdzenie.";

  return null;
}
