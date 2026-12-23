export const SHORTEST_PASSWORD = 8;

export function findPasswordProblem(password: string): string | null {
  if (password.length >= SHORTEST_PASSWORD) return null;

  return `Hasło musi mieć co najmniej ${SHORTEST_PASSWORD} znaków.`;
}
