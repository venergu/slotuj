"use client";

import { useState, type FormEvent } from "react";
import { Field } from "@/components/field";
import { isEmail } from "../booking/contact";
import { authClient } from "./auth-client";
import { useAccountRequest } from "./use-account-request";

export function ForgottenPasswordForm() {
  const [email, setEmail] = useState("");
  const { note, setNote, pending, setPending, send } = useAccountRequest();

  async function submit(event: FormEvent) {
    event.preventDefault();

    const address = email.trim();

    if (!isEmail(address)) {
      setNote("Wpisz e-mail, którym się logujesz.");
      return;
    }

    const asked = await send(() => authClient.requestPasswordReset({ email: address }), {
      other: "Nie udało się wysłać linku. Sprawdź e-mail.",
    });

    if (!asked) return;

    setPending(false);
    setNote(`Jeśli ${address} ma u nas konto, link jest już w drodze. Działa przez godzinę.`);
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label="E-mail"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-13 rounded-lg bg-wall font-bold text-white disabled:opacity-60"
      >
        Wyślij link
      </button>
      <p role="status" className="font-semibold empty:hidden">
        {note}
      </p>
    </form>
  );
}
