import type { Metadata } from "next";
import { AccountFrame } from "@/features/account/entry-frame";
import { SignUpForm } from "@/features/account/sign-up-form";

export const metadata: Metadata = { title: "Rejestracja" };

export default function SignUpPage() {
  return (
    <AccountFrame
      heading="Załóż konto"
      lead="Wizyty zarezerwowane z konta znajdziesz potem w jednym miejscu."
    >
      <SignUpForm />
    </AccountFrame>
  );
}
