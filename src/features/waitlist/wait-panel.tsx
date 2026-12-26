"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { formatShortDay } from "@/lib/dates";
import { formatTime } from "@/lib/time";
import type { Query } from "../booking/availability";
import { nameOf } from "../salon/plan";
import { waitForSlot } from "./actions";
import { DAY_PARTS, firstFull, outlook, PART_NAME, type Moments } from "./wait";

const CONNECTION_PROBLEM = "Brak połączenia z serwerem. Spróbuj jeszcze raz.";

export type WaitNews = "guest" | "account" | "email";

type WaitPanelProps = { query: Query; news: WaitNews };
type Result = { wish: string; problem: string | null };

export function WaitPanel({ query, news }: WaitPanelProps) {
  const { offer, service, staffChoice } = query;
  const [picked, setPicked] = useState<Moments | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, startTransition] = useTransition();
  const moments = picked ?? firstFull(query) ?? { date: offer.days[0], part: "any" };
  const now = outlook(query, moments);
  const request = { salonId: offer.salon.id, serviceId: service.id, staffChoice, ...moments };
  const wish = JSON.stringify(request);
  const answer = result?.wish === wish ? result : null;
  const who = staffChoice === "any" ? "ktokolwiek" : nameOf(offer.team, staffChoice);

  function send() {
    startTransition(async () => {
      try {
        setResult({ wish, problem: await waitForSlot(request) });
      } catch {
        setResult({ wish, problem: CONNECTION_PROBLEM });
      }
    });
  }

  return (
    <section
      aria-labelledby="czekanie-heading"
      className="mx-auto max-w-[1200px] px-5 pt-10 pb-12 md:px-6 md:pt-0"
    >
      <div className="flex flex-col gap-x-14 gap-y-6 rounded-[10px] bg-white p-5 md:flex-row md:flex-wrap md:p-7">
        <div className="flex min-w-0 md:flex-[1_1_300px] flex-col gap-2">
          <h2
            id="czekanie-heading"
            className="display text-[28px] leading-[1.1] tracking-[-0.02em] text-balance"
          >
            Nie pasuje Ci żadna godzina?
          </h2>
          <p className="max-w-[46ch] text-pretty">
            Wskaż dzień i porę. Gdy ktoś odwoła wizytę, zobaczysz wolne okienko w Moich wizytach
            {news === "email" && " i dostaniesz maila"}.
          </p>
          <p className="text-muted">
            {service.name}, {who}
          </p>
        </div>

        <div className="flex min-w-0 md:flex-[1.7_1_460px] flex-col gap-4">
          <div role="group" aria-label="Dzień" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {offer.days.map((date) => (
              <Choice
                key={date}
                selected={date === moments.date}
                onSelect={() => setPicked({ ...moments, date })}
              >
                {formatShortDay(date)}
              </Choice>
            ))}
          </div>
          <div role="group" aria-label="Pora dnia" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {DAY_PARTS.map((part) => (
              <Choice
                key={part}
                selected={part === moments.part}
                onSelect={() => setPicked({ ...moments, part })}
              >
                {PART_NAME[part].name}
                <span className="block text-[13px] font-normal">{PART_NAME[part].hours}</span>
              </Choice>
            ))}
          </div>
          <div className="flex min-h-12 flex-wrap items-center gap-x-5 gap-y-2">
            {now.kind === "closed" && <p>O tej porze nikt tu nie przyjmuje.</p>}
            {now.kind === "free" && (
              <p>
                Tu nie trzeba czekać. Wolne jest: <strong>{now.starts.map(formatTime).join(", ")}</strong>
              </p>
            )}
            {now.kind === "full" && news === "guest" && (
              <>
                <Link href="/logowanie" className={buttonClass({ variant: "wall" })}>
                  Zaloguj się, żeby czekać
                </Link>
                <span className="text-muted">O tej porze wszystko jest zajęte.</span>
              </>
            )}
            {now.kind === "full" && news !== "guest" && answer?.problem !== null && (
              <button
                type="button"
                disabled={pending}
                onClick={send}
                className={`${buttonClass({ variant: "wall" })} disabled:opacity-60`}
              >
                Czekam na okienko
              </button>
            )}
            <p role="status" className="empty:hidden">
              {answer?.problem}
              {answer?.problem === null && (
                <>
                  <strong>Czekasz na to okienko.</strong>{" "}
                  <Link href="/konto" className="font-semibold underline underline-offset-[3px]">
                    Zobacz w Moich wizytach
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

type ChoiceProps = { selected: boolean; onSelect: () => void; children: ReactNode };

function Choice({ selected, onSelect, children }: ChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`min-h-12 rounded-lg px-2 py-1.5 leading-[1.25] font-semibold ${selected ? "bg-wall text-white" : "bg-mist hover:bg-tint"}`}
    >
      {children}
    </button>
  );
}
