import type { Metadata } from "next";
import { AccountForm } from "@/features/account/account-form";
import { AccountFrame } from "@/features/account/entry-frame";

export const metadata: Metadata = { title: "Logowanie" };

export default function SignInPage() {
  return (
    <AccountFrame heading="Zaloguj się" lead="Po zalogowaniu zobaczysz swoje wizyty.">
      <AccountForm />
    </AccountFrame>
  );
}
