"use client";

import { useState } from "react";
import { Field } from "./field";

export function AccountForm() {
  const [showsNote, setShowsNote] = useState(false);

  return (
    <section className="flex flex-col gap-4 border-t-[1.5px] border-line pt-7">
      <h2 className="text-[18px] font-bold">Mam już konto</h2>
      <button
        type="button"
        onClick={() => setShowsNote(true)}
        className="min-h-13 rounded-lg border-[1.5px] border-wall bg-white font-bold"
      >
        Zaloguj przez Google
      </button>
      <Field label="E-mail" type="email" autoComplete="email" />
      <Field label="Hasło" type="password" autoComplete="current-password" />
      <button
        type="button"
        onClick={() => setShowsNote(true)}
        className="min-h-13 rounded-lg bg-wall font-bold text-white"
      >
        Zaloguj się
      </button>
      <p role="status" className="font-semibold empty:hidden">
        {showsNote && "Konta jeszcze nie działają. Wejdź jako demo, bez logowania."}
      </p>
    </section>
  );
}
