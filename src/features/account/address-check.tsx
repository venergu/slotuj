"use client";

import { buttonClass } from "@/components/button";
import { authClient } from "./auth-client";
import { useAccountRequest } from "./use-account-request";

export function AddressCheck({ email, linkFailed }: { email: string; linkFailed: boolean }) {
  const { note, setNote, pending, setPending, send } = useAccountRequest();

  async function sendAgain() {
    const sent = await send(() => authClient.sendVerificationEmail({ email }), {
      other: "Nie udało się wysłać maila. Odśwież stronę i spróbuj ponownie.",
    });

    if (!sent) return;

    setPending(false);
    setNote("Mail jest w drodze. Link działa przez godzinę.");
  }

  return (
    <section
      aria-label="Potwierdzenie adresu"
      className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] bg-white px-5 py-4"
    >
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
        <strong>
          {linkFailed ? "Ten link już nie działa. Wyślij sobie nowy." : "Potwierdź swój e-mail"}
        </strong>
        <span className="text-pretty text-muted">
          Kliknij link z maila na {email}. Potem zobaczysz tu też wizyty zarezerwowane bez logowania.
        </span>
        <span role="status" className="font-semibold empty:hidden">
          {note}
        </span>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={sendAgain}
        className={`${buttonClass({ variant: "quiet" })} disabled:opacity-60`}
      >
        Wyślij link
      </button>
    </section>
  );
}
