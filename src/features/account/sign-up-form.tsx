"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { HOME } from "@/lib/roles";
import { findContactProblem } from "../booking/contact";
import { authClient } from "./auth-client";
import { GoogleButton } from "./google-button";
import { findPasswordProblem, SHORTEST_PASSWORD } from "./password";
import { useAccountRequest } from "./use-account-request";

const REFUSALS = {
  422: "Ten e-mail ma już konto. Zaloguj się.",
  other: "Nie udało się założyć konta. Sprawdź wpisane dane.",
};

type SignUpFormProps = { goTo?: Route; signIn?: Route };

export function SignUpForm({ goTo = HOME.client, signIn = "/logowanie" }: SignUpFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const request = useAccountRequest();
  const { note, setNote, pending, send } = request;

  async function submit(event: FormEvent) {
    event.preventDefault();

    const contact = { name: name.trim(), email: email.trim() };
    const problem = findContactProblem(contact) ?? findPasswordProblem(password);

    if (problem) {
      setNote(problem);
      return;
    }

    const created = await send(() => authClient.signUp.email({ ...contact, password }), REFUSALS);

    if (created) window.location.assign(goTo);
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <GoogleButton goTo={goTo} signIn={signIn} request={request} />
      <Field
        label="Imię i nazwisko"
        autoComplete="name"
        maxLength={100}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Field
        label="E-mail"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <PasswordField
        label={`Hasło, co najmniej ${SHORTEST_PASSWORD} znaków`}
        autoComplete="new-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-13 rounded-lg bg-wall font-bold text-white disabled:opacity-60"
      >
        Zarejestruj się
      </button>
      <p role="status" className="font-semibold empty:hidden">
        {note}
      </p>
      <p>
        Masz już konto?{" "}
        <Link href={signIn} className="font-semibold underline underline-offset-[3px]">
          Zaloguj się
        </Link>
      </p>
    </form>
  );
}
