import { useState } from "react";
import { buttonClass } from "@/components/button";
import { CardHeading } from "@/components/panel-heading";
import { formatRange, formatTime, type TimeRange } from "@/lib/time";

type OpeningRow = { label: string; hours: TimeRange | null };

const DEMO_HOURS: readonly OpeningRow[] = [
  { label: "Poniedziałek do piątku", hours: { start: 600, end: 1140 } },
  { label: "Sobota", hours: { start: 600, end: 900 } },
  { label: "Niedziela", hours: null },
];

const DEFAULT_HOURS: TimeRange = { start: 600, end: 900 };
const CLOSED = "closed";
const EARLIEST = 6;
const LATEST = 22;
const CHOICES = Array.from({ length: LATEST - EARLIEST + 1 }, (_, index) => (EARLIEST + index) * 60);

export function OpeningHours() {
  const [rows, setRows] = useState(DEMO_HOURS);
  const [editing, setEditing] = useState(false);

  function change(label: string, hours: TimeRange | null) {
    setRows(rows.map((row) => (row.label === label ? { label, hours } : row)));
  }

  return (
    <section className="flex min-w-0 flex-[1_1_min(320px,100%)] flex-col gap-4 rounded-[10px] bg-white p-6">
      <CardHeading>Godziny otwarcia</CardHeading>
      <dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5">
        {rows.map(({ label, hours }) => (
          <div key={label} className="contents">
            <dt>{label}</dt>
            <dd className="font-bold">
              {editing ? (
                <HoursPicker
                  label={label}
                  hours={hours}
                  onChange={(changed) => change(label, changed)}
                />
              ) : (
                (hours && formatRange(hours)) || "zamknięte"
              )}
            </dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={() => setEditing(!editing)}
        className={`${buttonClass({ variant: editing ? "wall" : "quiet" })} self-start`}
      >
        {editing ? "Zapisz godziny" : "Zmień godziny"}
      </button>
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
