"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { PasswordField } from "@/components/password-field";
import { authClient } from "./auth-client";
import { findPasswordProblem, SHORTEST_PASSWORD } from "./password";
import { useAccountRequest } from "./use-account-request";

const link = "font-semibold underline underline-offset-[3px]";

export function NewPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [saved, setSaved] = useState(false);
  const { note, setNote, pending, send } = useAccountRequest();

  async function submit(event: FormEvent) {
    event.preventDefault();

    const problem = findPasswordProblem(password);

    if (problem) {
      setNote(problem);
      return;
    }

    const changed = await send(
      () => authClient.resetPassword({ newPassword: password, token }),
      { other: "Ten link już nie działa. Poproś o nowy." },
    );

    if (changed) setSaved(true);
  }

  if (saved) {
    return (
      <div className="flex flex-col items-start gap-5">
        <p role="status" className="font-semibold">
          Hasło zmienione.
        </p>
        <Link href="/logowanie" className={buttonClass({ variant: "wall", size: "lg" })}>
          Zaloguj się
        </Link>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <PasswordField
        label={`Nowe hasło, co najmniej ${SHORTEST_PASSWORD} znaków`}
        autoComplete="new-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-13 rounded-lg bg-wall font-bold text-white disabled:opacity-60"
      >
        Zapisz hasło
      </button>
      <p role="status" className="font-semibold empty:hidden">
        {note}
      </p>
      <p>
        <Link href="/haslo" className={link}>
          Poproś o nowy link
        </Link>
      </p>
    </form>
  );
}
