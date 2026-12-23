import type { Dispatch, ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { Field, SelectField } from "@/components/field";
import { CardHeading } from "@/components/panel-heading";
import { SERVICES, STAFF, STAFF_IDS } from "@/data/salon";
import { formatRange, formatTime } from "@/lib/time";
import { servicesThatFit, type CalendarAction, type NewVisit } from "./calendar-state";
import type { Visit } from "./visit";
import { STEP, visitRange } from "./planner";

type VisitDetailsProps = { visit: Visit; dispatch: Dispatch<CalendarAction> };

export function VisitDetails({ visit, dispatch }: VisitDetailsProps) {
  const { id, staffId, start } = visit;
  const service = SERVICES[visit.serviceId];

  return (
    <section className="flex flex-col gap-[18px] rounded-[10px] bg-white p-5">
      <div className="flex flex-col gap-1">
        <CardHeading>{visit.client}</CardHeading>
        <span>
          {service.name}, {service.price} zł
        </span>
        <span className="text-muted">
          {visit.depositPaid
            ? `Zaliczka ${service.deposit} zł opłacona`
            : "Zapis telefoniczny, bez zaliczki"}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-semibold">Godzina</span>
        <div className="grid grid-cols-[48px_1fr_48px] items-center gap-2">
          <StepButton
            label="15 minut wcześniej"
            onClick={() => dispatch({ type: "moveVisit", id, staffId, start: start - STEP })}
          >
            <path d="M4 10h12" />
          </StepButton>
          <span className="text-center text-[18px] font-bold tabular-nums">
            {formatRange(visitRange(visit))}
          </span>
          <StepButton
            label="15 minut później"
            onClick={() => dispatch({ type: "moveVisit", id, staffId, start: start + STEP })}
          >
            <path d="M4 10h12M10 4v12" />
          </StepButton>
        </div>
      </div>

      <SelectField
        label="Kto przyjmuje"
        value={staffId}
        onChange={(event) => {
          const chosen = STAFF_IDS.find((candidate) => candidate === event.target.value);

          if (chosen) dispatch({ type: "moveVisit", id, staffId: chosen, start });
        }}
      >
        {STAFF_IDS.map((candidate) => (
          <option key={candidate} value={candidate}>
            {STAFF[candidate].name}
          </option>
        ))}
      </SelectField>

      <button
        type="button"
        onClick={() => dispatch({ type: "cancelVisit", id })}
        className={buttonClass({ variant: "danger" })}
      >
        Odwołaj wizytę
      </button>
    </section>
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

type NewVisitFormProps = { draft: NewVisit; dispatch: Dispatch<CalendarAction> };

export function NewVisitForm({ draft, dispatch }: NewVisitFormProps) {
  const options = servicesThatFit(draft.gap);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        dispatch({ type: "saveNew", id: crypto.randomUUID() });
      }}
      className="flex flex-col gap-4 rounded-[10px] bg-white p-5"
    >
      <div className="flex flex-col gap-1">
        <CardHeading>Nowa wizyta</CardHeading>
        <span>
          {STAFF[draft.staffId].name}, {formatTime(draft.gap.start)}
        </span>
      </div>
      <Field
        label="Klient"
        type="text"
        placeholder="Imię i nazwisko"
        value={draft.client}
        onChange={(event) =>
          dispatch({ type: "editNew", change: { client: event.target.value } })
        }
      />
      <SelectField
        label="Usługa"
        value={draft.serviceId}
        onChange={(event) => {
          const serviceId = options.find((option) => option === event.target.value);

          if (serviceId) dispatch({ type: "editNew", change: { serviceId } });
        }}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {SERVICES[option].name}, {SERVICES[option].minutes} min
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
