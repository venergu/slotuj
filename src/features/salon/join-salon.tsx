"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { HOME } from "@/lib/roles";
import { joinSalon } from "./actions";

const NOT_SENT = "Brak połączenia z serwerem. Spróbuj jeszcze raz.";

export function JoinSalon({ token, email }: { token: string; email: string }) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function join() {
    setProblem(null);
    startTransition(async () => {
      const refusal = await joinSalon(token).catch(() => NOT_SENT);

      if (refusal) setProblem(refusal);
      else router.push(HOME.employee);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p>Konto {email} stanie się kontem pracownika. Do rezerwowania wizyt załóż potem osobne.</p>
      <button
        type="button"
        disabled={pending}
        onClick={join}
        className="min-h-13 rounded-lg bg-wall font-bold text-white disabled:opacity-60"
      >
        Dołącz do zespołu
      </button>
      <p role="status" className="font-semibold empty:hidden">
        {problem}
      </p>
    </div>
  );
}
