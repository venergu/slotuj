import { formatTime, type TimeRange } from "@/lib/time";

const DEFAULT_HOURS: TimeRange = { start: 600, end: 900 };
const CLOSED = "closed";
const EARLIEST = 6;
const LATEST = 22;
const CHOICES = Array.from({ length: LATEST - EARLIEST + 1 }, (_, index) => (EARLIEST + index) * 60);

type HoursPickerProps = {
  label: string;
  hours: TimeRange | null;
  emptyLabel: string;
  onChange: (hours: TimeRange | null) => void;
};

export function HoursPicker({ label, hours, emptyLabel, onChange }: HoursPickerProps) {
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
        <option value={CLOSED}>{emptyLabel}</option>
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
