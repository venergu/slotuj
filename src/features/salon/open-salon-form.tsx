"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { startSalon } from "./actions";
import { SalonFields } from "./salon-fields";
import { EMPTY_SALON, parseSalon } from "./salon-form";

const FIRST_PAGE = "/panel/salon";
const NOT_SENT = "Brak połączenia z serwerem. Salon nie został założony.";

export function OpenSalonForm({ ownerName }: { ownerName: string }) {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY_SALON);
  const [takesClients, setTakesClients] = useState(true);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();

    const parsed = parseSalon(values);

    if (!parsed.ok) {
      setProblem(parsed.problem);
      return;
    }

    setProblem(null);
    startTransition(async () => {
      const refusal = await startSalon(values, takesClients).catch(() => NOT_SENT);

      if (refusal) setProblem(refusal);
      else router.push(FIRST_PAGE);
    });
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <SalonFields values={values} onChange={setValues} />
      <label className="flex min-h-11 items-center gap-3 font-medium">
        <input
          type="checkbox"
          checked={takesClients}
          onChange={() => setTakesClients(!takesClients)}
          className="size-[22px] flex-none accent-wall"
        />
        {ownerName} też przyjmuje klientów
      </label>
      <button
        type="submit"
        disabled={pending}
        className="min-h-13 rounded-lg bg-wall font-bold text-white disabled:opacity-60"
      >
        {pending ? "Zakładam salon…" : "Załóż salon"}
      </button>
      <p role="status" className="font-semibold empty:hidden">
        {problem}
      </p>
      <p className="text-muted">
        Klienci zobaczą salon dopiero, gdy go opublikujesz. Do rezerwowania wizyt u innych potrzebne
        będzie osobne konto.
      </p>
    </form>
  );
}
