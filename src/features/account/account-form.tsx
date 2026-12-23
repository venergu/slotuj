"use client";

import { useState, type FormEvent } from "react";
import { Field } from "@/components/field";
import { HOME } from "@/lib/roles";
import { authClient } from "./auth-client";

const TOO_MANY_REQUESTS = 429;

function describeProblem(status: number): string {
  if (status === TOO_MANY_REQUESTS) return "Za dużo prób. Odczekaj chwilę i spróbuj ponownie.";
  if (status >= 500 || status === 0) return "Logowanie chwilowo nie działa. Spróbuj za chwilę.";

  return "Zły e-mail lub hasło.";
}

export function AccountForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (!email.trim() || !password) {
      setNote("Wpisz e-mail i hasło.");
      return;
    }

    setPending(true);
    setNote(null);

    const { data, error } = await authClient.signIn.email({ email: email.trim(), password });

    if (error) {
      setPending(false);
      setNote(describeProblem(error.status));
      return;
    }

    window.location.assign(data.user.role === "owner" ? HOME.owner : HOME.employee);
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-4 border-t-[1.5px] border-line pt-7"
    >
      <h2 className="text-[18px] font-bold">Mam już konto</h2>
      <button
        type="button"
        onClick={() => setNote("Logowanie przez Google nie jest jeszcze podłączone.")}
        className="min-h-13 rounded-lg border-[1.5px] border-wall bg-white font-bold"
      >
        Zaloguj przez Google
      </button>
      <Field
        label="E-mail"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <Field
        label="Hasło"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-13 rounded-lg bg-wall font-bold text-white disabled:opacity-60"
      >
        Zaloguj się
      </button>
      <p role="status" className="font-semibold empty:hidden">
        {note}
      </p>
    </form>
  );
}
