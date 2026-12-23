"use client";

import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { Field } from "@/components/field";
import { authClient } from "./auth-client";
import { findPasswordProblem, SHORTEST_PASSWORD } from "./password";
import { useAccountRequest } from "./use-account-request";

export function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const { note, setNote, pending, setPending, send } = useAccountRequest();

  async function submit(event: FormEvent) {
    event.preventDefault();

    const problem = currentPassword
      ? findPasswordProblem(newPassword)
      : "Wpisz obecne hasło.";

    if (problem) {
      setNote(problem);
      return;
    }

    const changed = await send(
      () =>
        authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true }),
      { other: "Obecne hasło się nie zgadza." },
    );

    if (!changed) return;

    setPending(false);
    setCurrentPassword("");
    setNewPassword("");
    setNote("Hasło zmienione. Na innych urządzeniach trzeba zalogować się od nowa.");
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-[420px] flex-col gap-4">
      <Field
        label="Obecne hasło"
        type="password"
        autoComplete="current-password"
        value={currentPassword}
        onChange={(event) => setCurrentPassword(event.target.value)}
      />
      <Field
        label={`Nowe hasło, co najmniej ${SHORTEST_PASSWORD} znaków`}
        type="password"
        autoComplete="new-password"
        value={newPassword}
        onChange={(event) => setNewPassword(event.target.value)}
      />
      <button
        type="submit"
        disabled={pending}
        className={`${buttonClass({ variant: "outline", size: "lg" })} disabled:opacity-60`}
      >
        Zmień hasło
      </button>
      <p role="status" className="font-semibold empty:hidden">
        {note}
      </p>
    </form>
  );
}
