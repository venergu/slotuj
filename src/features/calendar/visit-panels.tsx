import { useState, useTransition, type Dispatch, type FormEvent, type ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { Field, SelectField } from "@/components/field";
import { CardHeading } from "@/components/panel-heading";
import type { Moment } from "@/lib/clock";
import type { IsoDate } from "@/lib/dates";
import { formatRange, formatTime } from "@/lib/time";
import { isUpcoming } from "../booking/change-rules";
import { nameOf, teamOn, type SalonPlan } from "../salon/plan";
import { emailTerm } from "./actions";
import { servicesThatFit, type CalendarAction, type NewVisit } from "./calendar-state";
import type { Change } from "./changes";
import { STEP } from "./planner";
import type { Visit } from "./visit";

function describeDeposit({ depositPaid, deposit, email }: Visit): string {
  if (depositPaid) return `Zaliczka ${deposit} zł opłacona`;

  return email ? "Zapis przez internet, bez zaliczki" : "Zapis telefoniczny, bez zaliczki";
}

type VisitDetailsProps = {
  plan: SalonPlan;
  visit: Visit;
  now: Moment;
  onChange: (change: Change) => void;
};

export function VisitDetails({ plan, visit, now, onChange }: VisitDetailsProps) {
  const { id, staffId, start } = visit;

  return (
    <section className="flex flex-col gap-[18px] rounded-[10px] bg-white p-5">
      <div className="flex flex-col gap-1">
        <CardHeading>{visit.client}</CardHeading>
        <span>
          {visit.serviceName}, {visit.price} zł
        </span>
        <span className="text-muted">
          {describeDeposit(visit)}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-semibold">Godzina</span>
        <div className="grid grid-cols-[48px_1fr_48px] items-center gap-2">
          <StepButton
            label="15 minut wcześniej"
            onClick={() => onChange({ kind: "move", id, staffId, start: start - STEP })}
          >
            <path d="M4 10h12" />
          </StepButton>
          <span className="text-center text-[18px] font-bold tabular-nums">
            {formatRange(visit)}
          </span>
          <StepButton
            label="15 minut później"
            onClick={() => onChange({ kind: "move", id, staffId, start: start + STEP })}
          >
            <path d="M4 10h12M10 4v12" />
          </StepButton>
        </div>
      </div>

      <SelectField
        label="Kto przyjmuje"
        value={staffId}
        onChange={(event) => onChange({ kind: "move", id, staffId: event.target.value, start })}
      >
        {teamOn(plan, visit.date).map((member) => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </SelectField>

      {visit.email && isUpcoming(visit, now) && <TellClient key={`${staffId}-${start}`} id={id} />}

      <CancelButton
        key={id}
        refund={visit.paidByCard ? visit.deposit : 0}
        onCancel={() => onChange({ kind: "cancel", id })}
      />
    </section>
  );
}

function TellClient({ id }: { id: string }) {
  const [note, setNote] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send() {
    startTransition(async () => {
      const sent = await emailTerm(id).catch(() => false);

      setNote(sent ? "Mail wysłany." : "Nie udało się wysłać maila.");
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={send}
        className={`${buttonClass({ variant: "quiet" })} disabled:opacity-60`}
      >
        Wyślij klientowi ten termin
      </button>
      <p role="status" className="text-[15px] text-muted">
        {note ?? "O zmianie godziny lub osoby klient nie dowie się sam."}
      </p>
    </div>
  );
}

type CancelButtonProps = { refund: number; onCancel: () => void };

function CancelButton({ refund, onCancel }: CancelButtonProps) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => (refund > 0 ? setAsking(true) : onCancel())}
        className={buttonClass({ variant: "danger" })}
      >
        Odwołaj wizytę
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="font-semibold">
        Zaliczka {refund} zł wróci na kartę klienta. Tego nie da się cofnąć.
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className={buttonClass({ variant: "danger" })}>
          Odwołaj i zwróć
        </button>
        <button
          type="button"
          onClick={() => setAsking(false)}
          className={buttonClass({ variant: "quiet" })}
        >
          Zostaw
        </button>
      </div>
    </div>
  );
}

type StepButtonProps = { label: string; onClick: () => void; children: ReactNode };

function StepButton({ label, onClick, children }: StepButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex min-h-11 items-center justify-center rounded-lg border-[1.5px] border-line-strong bg-white"
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        {children}
      </svg>
    </button>
  );
}

type NewVisitFormProps = {
  plan: SalonPlan;
  date: IsoDate;
  draft: NewVisit;
  dispatch: Dispatch<CalendarAction>;
  onChange: (change: Change) => void;
};

export function NewVisitForm({ plan, date, draft, dispatch, onChange }: NewVisitFormProps) {
  const { staffId, service, gap, client } = draft;
  const options = servicesThatFit(plan, staffId, gap);

  function submit(event: FormEvent) {
    event.preventDefault();

    const visit: Visit = {
      id: crypto.randomUUID(),
      date,
      staffId,
      start: gap.start,
      end: gap.start + service.minutes,
      pauseAfter: service.pauseAfter,
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      deposit: service.deposit,
      client: client.trim(),
      email: null,
      depositPaid: false,
      paidByCard: false,
      finished: false,
    };

    onChange({ kind: "add", visit });
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-[10px] bg-white p-5"
    >
      <div className="flex flex-col gap-1">
        <CardHeading>Nowa wizyta</CardHeading>
        <span>
          {nameOf(plan.team, staffId)}, {formatTime(gap.start)}
        </span>
      </div>
      <Field
        label="Klient"
        type="text"
        placeholder="Imię i nazwisko"
        value={client}
        onChange={(event) =>
          dispatch({ type: "editNew", change: { client: event.target.value } })
        }
      />
      <SelectField
        label="Usługa"
        value={service.id}
        onChange={(event) => {
          const chosen = options.find(({ id }) => id === event.target.value);

          if (chosen) dispatch({ type: "editNew", change: { service: chosen } });
        }}
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}, {option.minutes} min
          </option>
        ))}
      </SelectField>
      <div className="flex gap-2">
        <button type="submit" className={`${buttonClass({ variant: "wall" })} flex-1`}>
          Zapisz wizytę
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: "closeNew" })}
          className={buttonClass({ variant: "quiet" })}
        >
          Anuluj
        </button>
      </div>
    </form>
  );
}
