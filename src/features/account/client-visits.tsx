"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { Notice } from "@/components/notice";
import type { Moment } from "@/lib/clock";
import { formatLongDay } from "@/lib/dates";
import { formatTime } from "@/lib/time";
import { useClock } from "@/lib/use-clock";
import { useSaved } from "@/lib/use-saved";
import type { ClientVisit } from "@/server/visits";
import { isDayAhead, isUpcoming } from "../booking/change-rules";
import type { Opinion } from "../reviews/review";
import { PastVisit } from "./past-visit";
import { cancelMyVisit, removeMyReview, reviewMyVisit } from "./visit-actions";

type ClientVisitsProps = {
  visits: readonly ClientVisit[];
  now: Moment;
  starsOnly: boolean;
  children: ReactNode;
};

export function ClientVisits({ visits, now: loadedAt, starsOnly, children }: ClientVisitsProps) {
  const now = useClock(loadedAt);
  const { data, problem, pending, save } = useSaved(visits);
  const [note, setNote] = useState<string | null>(null);
  const isPlanned = (visit: ClientVisit) =>
    !visit.cancelled && !visit.finished && isUpcoming(visit, now);
  const planned = data.filter(isPlanned);
  const past = data.filter((visit) => !isPlanned(visit)).reverse();

  function cancel(visit: ClientVisit) {
    setNote(null);
    save(
      () => cancelMyVisit(visit.id),
      ({ saved }) => {
        const isRefunded = saved.some(({ id, refunded }) => id === visit.id && refunded);

        setNote(
          isRefunded
            ? `Wizyta odwołana. Zaliczka ${visit.deposit} zł wraca na kartę.`
            : "Wizyta odwołana.",
        );
      },
    );
  }

  function review(visit: ClientVisit, opinion: Opinion | null, close: () => void) {
    setNote(null);
    save(
      () => (opinion ? reviewMyVisit(visit.id, opinion) : removeMyReview(visit.id)),
      () => {
        close();
        setNote(opinion ? `Dziękujemy. Opinia jest już na stronie: ${visit.salon.name}.` : "Opinia usunięta.");
      },
    );
  }

  return (
    <>
      <div role="status" className="-mb-6 empty:hidden">
        {problem && <Notice tone="bad">{problem}</Notice>}
        {note && !problem && <Notice tone="good">{note}</Notice>}
      </div>
      <section className="flex flex-col gap-4">
        <h2 className="text-[20px] font-bold">Nadchodzące</h2>
        {planned.length === 0 ? (
          <p className="text-muted">Nie masz zaplanowanych wizyt.</p>
        ) : (
          <ul className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
            {planned.map((visit) => (
              <PlannedVisit
                key={visit.id}
                visit={visit}
                canMove={isDayAhead(visit, now)}
                pending={pending}
                onCancel={() => cancel(visit)}
              />
            ))}
          </ul>
        )}
      </section>

      {children}

      {past.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-[20px] font-bold">Poprzednie i odwołane</h2>
          <ul className="flex flex-col">
            {past.map((visit) => (
              <PastVisit
                key={visit.id}
                visit={visit}
                now={now}
                starsOnly={starsOnly}
                pending={pending}
                problem={problem}
                onReview={(opinion, close) => review(visit, opinion, close)}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

type PlannedVisitProps = {
  visit: ClientVisit;
  canMove: boolean;
  pending: boolean;
  onCancel: () => void;
};

function PlannedVisit({ visit, canMove, pending, onCancel }: PlannedVisitProps) {
  const [asking, setAsking] = useState(false);
  const paid = visit.depositPaid ? visit.deposit : 0;

  return (
    <li className="flex flex-col gap-1 rounded-[32px_32px_4px_4px] bg-lamp px-6 pt-8 pb-6">
      <span className="font-semibold">{formatLongDay(visit.date)}</span>
      <span className="display text-[64px] leading-none tracking-[-0.05em] tabular-nums">
        {formatTime(visit.start)}
      </span>
      <strong className="mt-2 text-[18px]">{visit.serviceName}</strong>
      <span>
        {visit.staffName}, {visit.end - visit.start} min
      </span>
      <span>
        {visit.salon.name}, {visit.salon.street}, {visit.salon.city}
      </span>
      <span className="mt-2">
        {paid > 0 && `Zaliczka ${paid} zł opłacona. `}Na miejscu {visit.price - paid} zł.
      </span>
      {asking ? (
        <div className="mt-3 flex flex-col gap-3 border-t border-ink/20 pt-4">
          <p className="font-semibold">{describeCancelling(paid, canMove)}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={onCancel}
              className={`${buttonClass({ variant: "wall" })} disabled:opacity-60`}
            >
              Tak, odwołaj
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setAsking(false)}
              className="min-h-11 px-2 font-semibold underline underline-offset-[3px]"
            >
              Zostaw
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {canMove && (
            <Link
              href={`/konto/przeloz/${visit.id}`}
              className={buttonClass({ variant: "wall" })}
            >
              Przełóż
            </Link>
          )}
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="min-h-11 px-2 first:-ml-2 font-semibold underline underline-offset-[3px]"
          >
            Odwołaj
          </button>
        </div>
      )}
    </li>
  );
}

function describeCancelling(paid: number, isEarly: boolean): string {
  if (paid === 0) return "Odwołać tę wizytę?";
  if (isEarly) return `Odwołać? Zwrócimy całą zaliczkę, ${paid} zł.`;

  return `Odwołać? Do wizyty zostało mniej niż 24 godziny, więc zaliczka ${paid} zł nie wróci.`;
}
