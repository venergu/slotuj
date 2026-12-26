import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { FormLoading } from "@/components/loading";
import { AccountFrame } from "@/features/account/entry-frame";
import { ForgottenPasswordForm } from "@/features/account/forgotten-password-form";
import { canSendEmails } from "@/server/email";

export const metadata: Metadata = { title: "Nowe hasło" };

export default function ForgottenPasswordPage() {
  return (
    <AccountFrame
      heading="Nie pamiętasz hasła?"
      lead="Podaj e-mail z konta. Wyślemy link, pod którym ustawisz nowe hasło."
    >
      <Suspense fallback={<FormLoading />}>
        <Request />
      </Suspense>
      <p>
        <Link href="/logowanie" className="font-semibold underline underline-offset-[3px]">
          Wróć do logowania
        </Link>
      </p>
    </AccountFrame>
  );
}

async function Request() {
  await io();

  if (canSendEmails()) return <ForgottenPasswordForm />;

  return <p role="status">Wysyłka maili jest teraz wyłączona, więc nie możemy wysłać linku.</p>;
}
