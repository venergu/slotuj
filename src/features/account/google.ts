const PROBLEMS: Record<string, string> = {
  access_denied: "Logowanie przez Google zostało przerwane.",
  account_not_linked:
    "Ten e-mail ma już konto, ale nie jest potwierdzony. Zaloguj się hasłem i kliknij link z maila, a potem Google też zadziała.",
};

export function describeGoogleProblem(error: unknown): string | null {
  if (typeof error !== "string") return null;

  return PROBLEMS[error] ?? "Nie udało się zalogować przez Google. Spróbuj jeszcze raz.";
}
