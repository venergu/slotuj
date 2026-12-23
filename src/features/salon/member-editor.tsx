import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { Field, SelectField } from "@/components/field";
import { HoursPicker } from "@/components/hours-picker";
import type { Shift } from "@/data/salon";
import { formatTime } from "@/lib/time";
import { LONGEST_PERSON_NAME, PAUSE_LENGTHS, type MemberValues } from "./member-form";

const NO_PAUSE = "none";
const USUAL_PAUSE = 30;
const PAUSE_STARTS = Array.from({ length: 27 }, (_, index) => 480 + index * 30);

export const WEEKDAYS = [
  { weekday: 1, label: "Poniedziałek", short: "pon." },
  { weekday: 2, label: "Wtorek", short: "wt." },
  { weekday: 3, label: "Środa", short: "śr." },
  { weekday: 4, label: "Czwartek", short: "czw." },
  { weekday: 5, label: "Piątek", short: "pt." },
  { weekday: 6, label: "Sobota", short: "sob." },
  { weekday: 0, label: "Niedziela", short: "niedz." },
] as const;

type MemberEditorProps = {
  start: MemberValues;
  isNew: boolean;
  pending: boolean;
  onSave: (values: MemberValues) => void;
  onRemove: () => void;
  onClose: () => void;
};

export function MemberEditor(props: MemberEditorProps) {
  const { start, isNew, pending, onSave, onRemove, onClose } = props;
  const [values, setValues] = useState(start);
  const [asking, setAsking] = useState(false);
  const { name, pause, week } = values;

  function changeDay(weekday: number, shift: Shift) {
    setValues({ ...values, week: week.map((old, day) => (day === weekday ? shift : old)) });
  }

  function changePause(input: string) {
    if (input === NO_PAUSE) {
      setValues({ ...values, pause: null });
      return;
    }

    const length = pause ? pause.end - pause.start : USUAL_PAUSE;
    const from = Number(input);

    setValues({ ...values, pause: { start: from, end: from + length } });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(values);
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-[18px] pt-4 pb-2">
      <Field
        label="Imię i nazwisko"
        maxLength={LONGEST_PERSON_NAME}
        value={name}
        onChange={(event) => setValues({ ...values, name: event.target.value })}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 font-semibold">Zwykły tydzień pracy</legend>
        {WEEKDAYS.map(({ weekday, label }) => (
          <div key={weekday} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span>{label}</span>
            <HoursPicker
              label={label}
              hours={week[weekday]}
              emptyLabel="wolne"
              onChange={(shift) => changeDay(weekday, shift)}
            />
          </div>
        ))}
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label="Przerwa od"
          value={pause?.start ?? NO_PAUSE}
          onChange={(event) => changePause(event.target.value)}
        >
          <option value={NO_PAUSE}>bez przerwy</option>
          {PAUSE_STARTS.map((minutes) => (
            <option key={minutes} value={minutes}>
              {formatTime(minutes)}
            </option>
          ))}
        </SelectField>
        {pause && (
          <SelectField
            label="Jak długo"
            value={pause.end - pause.start}
            onChange={(event) =>
              setValues({
                ...values,
                pause: { ...pause, end: pause.start + Number(event.target.value) },
              })
            }
          >
            {PAUSE_LENGTHS.map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} min
              </option>
            ))}
          </SelectField>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending}
          className={`${buttonClass({ variant: "wall" })} px-5`}
        >
          {isNew ? "Dodaj do zespołu" : "Zapisz"}
        </button>
        <button type="button" onClick={onClose} className={buttonClass({ variant: "quiet" })}>
          Anuluj
        </button>
        {!isNew && !asking && (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className={`${buttonClass({ variant: "danger" })} ml-auto`}
          >
            Usuń z zespołu
          </button>
        )}
      </div>
      {asking && (
        <div className="flex flex-col items-start gap-3 rounded-[10px] bg-alarm-soft px-5 py-4">
          <p className="font-semibold">
            {name} zniknie z rezerwacji, grafiku i usług. Dawne wizyty i statystyki zostaną.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={onRemove}
              className={buttonClass({ variant: "danger" })}
            >
              Tak, usuń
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
      )}
    </form>
  );
}
