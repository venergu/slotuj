import { useState } from "react";

type Answer<Data> = { data: Data; error: null } | { data: null; error: { status: number } };
type Refusals = Partial<Record<number, string>> & { other: string };

const TOO_MANY_REQUESTS = 429;

function describeProblem(status: number, refusals: Refusals): string {
  if (status === TOO_MANY_REQUESTS) return "Za dużo prób. Odczekaj chwilę i spróbuj ponownie.";
  if (status >= 500 || status === 0) return "Coś nie działa po naszej stronie. Spróbuj za chwilę.";

  return refusals[status] ?? refusals.other;
}

export function useAccountRequest(firstNote: string | null = null) {
  const [note, setNote] = useState(firstNote);
  const [pending, setPending] = useState(false);

  async function send<Data>(
    request: () => Promise<Answer<Data>>,
    refusals: Refusals,
  ): Promise<Data | null> {
    setPending(true);
    setNote(null);

    const { data, error } = await request().catch(() => ({ data: null, error: { status: 0 } }));

    if (!error) return data;

    setPending(false);
    setNote(describeProblem(error.status, refusals));

    return null;
  }

  return { note, setNote, pending, setPending, send };
}
