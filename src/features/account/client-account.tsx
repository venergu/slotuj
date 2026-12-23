import Link from "next/link";
import { buttonClass } from "@/components/button";
import { NOW, SALON, STAFF, TODAY } from "@/data/salon";
import { formatLongDay } from "@/lib/dates";
import { formatTime } from "@/lib/time";
import type { Visit } from "../calendar/visit";
import { PasswordForm } from "./password-form";
import { SignOutButton } from "./sign-out-button";

function isUpcoming({ date, end }: Visit): boolean {
  return date > TODAY || (date === TODAY && end > NOW);
}

type ClientAccountProps = { name: string; email: string; visits: readonly Visit[] };

export function ClientAccount({ name, email, visits }: ClientAccountProps) {
  const upcoming = visits.filter(isUpcoming);
  const past = visits.filter((visit) => !isUpcoming(visit)).reverse();

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col px-5 pb-14 md:px-6">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-5">
        <Link href="/rezerwacja" className="display text-[24px] tracking-[-0.01em]">
          {SALON.name}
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
          <Link href="/rezerwacja" className={buttonClass({ variant: "wall", size: "lg" })}>
            Zarezerwuj wizytę
          </Link>
        </div>

        <section className="flex flex-col gap-4">
          <h2 className="text-[20px] font-bold">Nadchodzące</h2>
          {upcoming.length === 0 ? (
            <p className="text-muted">Nie masz zaplanowanych wizyt.</p>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((visit) => (
                <UpcomingVisit key={visit.id} visit={visit} />
              ))}
            </ul>
          )}
        </section>

        {past.length > 0 && (
          <section className="flex flex-col gap-4">
            <h2 className="text-[20px] font-bold">Poprzednie</h2>
            <ul className="flex flex-col">
              {past.map((visit) => (
                <PastVisit key={visit.id} visit={visit} />
              ))}
            </ul>
          </section>
        )}

        <section className="flex flex-col gap-4 border-t-[1.5px] border-line pt-8">
          <h2 className="text-[20px] font-bold">Hasło</h2>
          <PasswordForm />
        </section>
      </main>
    </div>
  );
}

function UpcomingVisit({ visit }: { visit: Visit }) {
  const paid = visit.depositPaid ? visit.deposit : 0;

  return (
    <li className="flex flex-col gap-1 rounded-[32px_32px_4px_4px] bg-lamp px-6 pt-8 pb-6">
      <span className="font-semibold">{formatLongDay(visit.date)}</span>
      <span className="display text-[64px] leading-none tracking-[-0.05em] tabular-nums">
        {formatTime(visit.start)}
      </span>
      <strong className="mt-2 text-[18px]">{visit.serviceName}</strong>
      <span>
        {STAFF[visit.staffId].name}, {visit.end - visit.start} min
      </span>
      <span className="mt-2">
        {paid > 0 && `Zaliczka ${paid} zł opłacona. `}Na miejscu {visit.price - paid} zł.
      </span>
    </li>
  );
}

function PastVisit({ visit }: { visit: Visit }) {
  return (
    <li className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-line-soft py-3">
      <span>
        <strong>{visit.serviceName}</strong>, {STAFF[visit.staffId].name}
      </span>
      <span className="text-muted">
        {formatLongDay(visit.date)}, {formatTime(visit.start)}
      </span>
    </li>
  );
}
