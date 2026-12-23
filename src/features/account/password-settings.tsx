import Link from "next/link";
import { PasswordForm } from "./password-form";

export function PasswordSettings({ hasPassword }: { hasPassword: boolean }) {
  if (hasPassword) return <PasswordForm />;

  return (
    <p>
      Logujesz się przez Google, więc hasło nie jest potrzebne. Jeśli chcesz je mieć,{" "}
      <Link href="/haslo" className="font-semibold underline underline-offset-[3px]">
        wyślij sobie link
      </Link>
      .
    </p>
  );
}
