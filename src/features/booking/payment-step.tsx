import { useRef, useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { Cornice } from "@/components/cornice";
import { Field } from "@/components/field";
import type { Moment } from "@/lib/clock";
import type { Reservation } from "./availability";
import { isDayAhead } from "./change-rules";
import { findContactProblem, type Contact } from "./contact";
import type { CardForm } from "./pay-by-card";
import { describeReservation } from "./reservation-text";
import { StripeFields } from "./stripe-fields";
import { useHoldTimer } from "./use-hold-timer";

type PaymentStepProps = {
  reservation: Reservation;
  now: Moment;
  contact: Contact;
  stripeKey: string | null;
  pending: boolean;
  refusal: string | null;
  onEditContact: (contact: Contact) => void;
  onPay: (card: CardForm | null) => void;
  onChangeSlot: () => void;
  onExpire: () => void;
};

export function PaymentStep({
  reservation,
  now,
  contact,
  stripeKey,
  pending,
  refusal,
  onEditContact,
  onPay,
  onChangeSlot,
  onExpire,
}: PaymentStepProps) {
  const cardRef = useRef<CardForm>(null);
  const [mistake, setMistake] = useState<string | null>(null);
  const problem = mistake ?? refusal;
  const timeLeft = useHoldTimer(onExpire);
  const visit = describeReservation(reservation);

  function edit(change: Partial<Contact>) {
    setMistake(null);
    onEditContact({ ...contact, ...change });
  }

  function submit(event: FormEvent) {
    event.preventDefault();

    const found = findContactProblem(contact);

    if (found) {
      setMistake(found);
      return;
    }

    setMistake(null);
    onPay(cardRef.current);
  }

  return (
    <main className="flex min-h-dvh flex-col md:mx-auto md:min-h-0 md:max-w-[1200px] md:flex-row md:flex-wrap md:items-start md:gap-x-[72px] md:gap-y-10 md:px-6 md:pt-5 md:pb-12">
      <PhoneSummary visit={visit} timeLeft={timeLeft} />

      <form
        onSubmit={submit}
        noValidate
        className="flex min-w-0 flex-1 flex-col gap-3.5 px-5 pt-[22px] pb-7 md:flex-[1.3_1_min(460px,100%)] md:gap-7 md:p-0"
      >
        <button
          type="button"
          disabled={pending}
          onClick={onChangeSlot}
          className="hidden min-h-11 self-start font-semibold text-wall underline underline-offset-[3px] md:block"
        >
          Zmień termin
        </button>
        <h1 className="display text-[34px] leading-none tracking-[-0.03em] text-balance md:text-[52px]">
          {visit.deposit ? `Wpłać ${visit.deposit} zł zaliczki` : "Potwierdź rezerwację"}
        </h1>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3.5 md:gap-[18px]">
          <Field
            label="Imię i nazwisko"
            type="text"
            autoComplete="name"
            value={contact.name}
            onChange={(event) => edit({ name: event.target.value })}
            tall
          />
          <Field
            label="E-mail"
            type="email"
            autoComplete="email"
            value={contact.email}
            onChange={(event) => edit({ email: event.target.value })}
            tall
          />
        </div>

        {visit.deposit > 0 &&
          (stripeKey ? (
            <StripeFields ref={cardRef} stripeKey={stripeKey} deposit={visit.deposit} />
          ) : (
            <SampleCard />
          ))}

        {problem && (
          <div
            role="alert"
            className="rounded-lg bg-alarm-soft px-4 py-3 font-semibold text-alarm-ink"
          >
            {problem}
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2.5 md:mt-0 md:flex-row md:flex-wrap md:items-center md:gap-x-6 md:gap-y-4">
          <button
            type="submit"
            disabled={pending}
            className={`${buttonClass({ variant: "wall", size: "lg" })} disabled:opacity-60 md:px-8`}
          >
            {visit.deposit ? `Zapłać ${visit.deposit} zł` : "Rezerwuję"}
          </button>
          <span className="hidden flex-[1_1_240px] text-[15px] text-muted md:block">
            {describeDeposit(reservation, now)}
          </span>
          <span className="text-center text-[14px] text-muted md:hidden">
            {visit.deposit
              ? "Tryb testowy Stripe, nic nie zostanie pobrane"
              : "Bez zaliczki, zapłacisz na miejscu"}
          </span>
          <button
            type="button"
            disabled={pending}
            onClick={onChangeSlot}
            className="min-h-11 font-semibold underline underline-offset-[3px] md:hidden"
          >
            Zmień termin
          </button>
        </div>
      </form>

      <DesktopSummary visit={visit} timeLeft={timeLeft} />
    </main>
  );
}

function describeDeposit({ service, slot }: Reservation, now: Moment): string {
  if (service.deposit === 0) return "Ta usługa nie wymaga zaliczki. Zapłacisz na miejscu.";
  if (isDayAhead(slot, now)) {
    return "Zwrócimy całość, jeśli odwołasz co najmniej 24 godziny przed wizytą.";
  }

  return "Do wizyty zostało mniej niż 24 godziny, więc zaliczka nie wróci po odwołaniu.";
}

function SampleCard() {
  return (
    <fieldset className="flex flex-col gap-3.5 md:gap-[18px]">
      <legend className="sr-only text-[18px] font-bold md:not-sr-only md:mb-2.5">Karta</legend>
      <div className="hidden rounded-lg bg-tint px-4 py-3 text-[15px] md:block">
        Tryb testowy Stripe. Numer karty jest przykładowy i nic nie zostanie pobrane.
      </div>
      <Field
        label="Numer karty"
        type="text"
        inputMode="numeric"
        defaultValue="4242 4242 4242 4242"
        readOnly
        tall
      />
      <div className="grid grid-cols-2 gap-3 md:gap-[18px]">
        <Field label="Ważna do" type="text" defaultValue="12 / 34" readOnly tall />
        <Field label="CVC" type="text" defaultValue="123" readOnly tall />
      </div>
    </fieldset>
  );
}

type SummaryProps = { visit: ReturnType<typeof describeReservation>; timeLeft: string };

function PhoneSummary({ visit, timeLeft }: SummaryProps) {
  return (
    <div className="text-white md:hidden">
      <div className="h-3 bg-wall" />
      <div className="mt-1 flex items-center gap-[18px] bg-wall px-5 pt-[18px] pb-5">
        <div className="display flex-none rounded-[18px_18px_3px_3px] bg-lamp px-3.5 pt-5 pb-2.5 text-[44px] leading-none tracking-[-0.04em] text-ink">
          {visit.time}
        </div>
        <div className="flex flex-col leading-[1.35]">
          <strong>{visit.day}</strong>
          <span>{visit.service}</span>
          <span>{visit.staffWithTime}</span>
        </div>
      </div>
      <div className="mt-1 flex items-center justify-between bg-wall px-5 py-2.5">
        <span>Trzymamy dla Ciebie</span>
        <span className="display text-[20px] tabular-nums">{timeLeft}</span>
      </div>
    </div>
  );
}

function DesktopSummary({ visit, timeLeft }: SummaryProps) {
  return (
    <aside className="hidden min-w-0 flex-[1_1_min(340px,100%)] text-white md:block">
      <Cornice />
      <div className="mt-1 flex flex-col gap-6 bg-wall p-8">
        <div className="flex flex-col gap-1 rounded-[28px_28px_4px_4px] bg-lamp px-6 pt-7 pb-6 text-ink">
          <span className="text-[18px] font-semibold">{visit.day}</span>
          <span className="display text-[96px] leading-[.95] tracking-[-0.05em] tabular-nums">
            {visit.time}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[20px] font-bold">{visit.service}</span>
          <span className="text-hush">{visit.staffWithTime}</span>
        </div>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2.5">
          <dt>Zaliczka teraz</dt>
          <dd className="font-bold">{visit.deposit} zł</dd>
          <dt>Reszta na miejscu</dt>
          <dd className="font-bold">{visit.rest} zł</dd>
        </dl>
      </div>
      <div className="mt-1 flex items-center justify-between gap-4 bg-wall px-8 py-5">
        <span>Trzymamy to okienko dla Ciebie</span>
        <span className="display text-[26px] tabular-nums">{timeLeft}</span>
      </div>
    </aside>
  );
}
