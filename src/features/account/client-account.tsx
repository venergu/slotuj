import Link from "next/link";
import { buttonClass } from "@/components/button";
import { PRODUCT_NAME } from "@/data/salon";
import type { Moment } from "@/lib/clock";
import type { ClientVisit } from "@/server/visits";
import { MyWaits } from "../waitlist/my-waits";
import type { MyWait } from "../waitlist/wait";
import { AddressCheck } from "./address-check";
import { ClientVisits } from "./client-visits";
import { PasswordSettings } from "./password-settings";
import { SignOutButton } from "./sign-out-button";

type ClientAccountProps = {
  name: string;
  email: string;
  needsCheck: boolean;
  linkFailed: boolean;
  hasPassword: boolean;
  shared: boolean;
  visits: readonly ClientVisit[];
  waits: readonly MyWait[];
  now: Moment;
};

export function ClientAccount(props: ClientAccountProps) {
  const { name, email, needsCheck, linkFailed, hasPassword, shared, visits, waits, now } = props;

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col px-5 pb-14 md:px-6">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-5">
        <Link href="/" className="display text-[24px] tracking-[-0.03em]">
          {PRODUCT_NAME}
        </Link>
        <SignOutButton />
      </header>
      <main className="flex flex-col gap-12 pt-4">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="display text-[44px] leading-none tracking-[-0.03em] md:text-[56px]">
              Moje wizyty
            </h1>
            <p className="break-words text-muted">
              {name}, {email}
            </p>
          </div>
          <Link href="/" className={buttonClass({ variant: "wall", size: "lg" })}>
            Zarezerwuj wizytę
          </Link>
        </div>

        {needsCheck && <AddressCheck email={email} linkFailed={linkFailed} />}

        <ClientVisits visits={visits} now={now} starsOnly={shared}>
          <MyWaits waits={waits} />
        </ClientVisits>

        {!shared && (
          <section className="flex flex-col gap-4 border-t-[1.5px] border-line pt-8">
            <h2 className="text-[20px] font-bold">Hasło</h2>
            <PasswordSettings hasPassword={hasPassword} />
          </section>
        )}
      </main>
    </div>
  );
}
