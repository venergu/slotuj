import { useState } from "react";
import { buttonClass } from "@/components/button";
import { CardHeading } from "@/components/panel-heading";
import { DAY_KINDS, type DayKind, type OpeningHours } from "@/data/salon";
import { formatRange, formatTime, type TimeRange } from "@/lib/time";

const LABELS: Record<DayKind, string> = {
  weekdays: "Poniedziałek do piątku",
  saturday: "Sobota",
  sunday: "Niedziela",
};

const DEFAULT_HOURS: TimeRange = { start: 600, end: 900 };
const CLOSED = "closed";
const EARLIEST = 6;
const LATEST = 22;
const CHOICES = Array.from({ length: LATEST - EARLIEST + 1 }, (_, index) => (EARLIEST + index) * 60);

type OpeningHoursCardProps = {
  opening: OpeningHours;
  pending: boolean;
  onSave: (opening: OpeningHours, onSaved: () => void) => void;
};

export function OpeningHoursCard({ opening, pending, onSave }: OpeningHoursCardProps) {
  const [draft, setDraft] = useState<OpeningHours | null>(null);
  const shown = draft ?? opening;

  function submit() {
    if (draft) onSave(draft, () => setDraft(null));
    else setDraft(opening);
  }

  return (
    <section className="flex min-w-0 flex-[1_1_min(320px,100%)] flex-col gap-4 rounded-[10px] bg-white p-6">
      <CardHeading>Godziny otwarcia</CardHeading>
      <dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5">
        {DAY_KINDS.map((day) => {
          const hours = shown[day];

          return (
            <div key={day} className="contents">
              <dt>{LABELS[day]}</dt>
              <dd className="font-bold">
                {draft ? (
                  <HoursPicker
                    label={LABELS[day]}
                    hours={hours}
                    onChange={(changed) => setDraft({ ...draft, [day]: changed })}
                  />
                ) : (
                  (hours && formatRange(hours)) || "zamknięte"
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={submit}
          className={buttonClass({ variant: draft ? "wall" : "quiet" })}
        >
          {draft ? "Zapisz godziny" : "Zmień godziny"}
        </button>
        {draft && (
          <button
            type="button"
            onClick={() => setDraft(null)}
            className={buttonClass({ variant: "quiet" })}
          >
            Anuluj
          </button>
        )}
      </div>
    </section>
  );
}

type HoursPickerProps = {
  label: string;
  hours: TimeRange | null;
  onChange: (hours: TimeRange | null) => void;
};

function HoursPicker({ label, hours, onChange }: HoursPickerProps) {
  const select = "h-11 rounded-lg border-[1.5px] border-line-strong bg-white px-2";

  function changeStart(value: string) {
    if (value === CLOSED) {
      onChange(null);
      return;
    }

    const start = Number(value);
    const { end } = hours ?? DEFAULT_HOURS;

    onChange({ start, end: Math.max(end, start + 60) });
  }

  return (
    <span className="flex gap-1.5">
      <select
        aria-label={`${label}, od`}
        value={hours?.start ?? CLOSED}
        onChange={(event) => changeStart(event.target.value)}
        className={select}
      >
        <option value={CLOSED}>zamknięte</option>
        {CHOICES.slice(0, -1).map((choice) => (
          <option key={choice} value={choice}>
            {formatTime(choice)}
          </option>
        ))}
      </select>
      {hours && (
        <select
          aria-label={`${label}, do`}
          value={hours.end}
          onChange={(event) => onChange({ ...hours, end: Number(event.target.value) })}
          className={select}
        >
          {CHOICES.filter((choice) => choice > hours.start).map((choice) => (
            <option key={choice} value={choice}>
              {formatTime(choice)}
            </option>
          ))}
        </select>
      )}
    </span>
  );
}
