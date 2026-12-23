"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { HOME } from "@/lib/roles";
import { authClient } from "./auth-client";
import { GoogleButton } from "./google-button";
import { useAccountRequest } from "./use-account-request";

type AccountFormProps = { clientGoesTo?: Route; signIn?: Route; problem?: string | null };

export function AccountForm(props: AccountFormProps) {
  const { clientGoesTo = HOME.client, signIn = "/logowanie", problem = null } = props;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const request = useAccountRequest(problem);
  const { note, setNote, pending, send } = request;

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (!email.trim() || !password) {
      setNote("Wpisz e-mail i hasło.");
      return;
    }

    const signedIn = await send(
      () => authClient.signIn.email({ email: email.trim(), password }),
      { other: "Zły e-mail lub hasło." },
    );

    if (!signedIn) return;

    const { role } = signedIn.user;

    window.location.assign(role === "client" ? clientGoesTo : HOME[role]);
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <GoogleButton goTo={clientGoesTo} signIn={signIn} request={request} />
      <Field
        label="E-mail"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <PasswordField
        label="Hasło"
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
      <p>
        <Link href="/haslo" className="font-semibold underline underline-offset-[3px]">
          Nie pamiętasz hasła?
        </Link>
      </p>
      <p>
        Nie masz konta?{" "}
        <Link href="/rejestracja" className="font-semibold underline underline-offset-[3px]">
          Zarejestruj się
        </Link>{" "}
        albo{" "}
        <Link href="/demo" className="font-semibold underline underline-offset-[3px]">
          obejrzyj demo
        </Link>
      </p>
    </form>
  );
}
