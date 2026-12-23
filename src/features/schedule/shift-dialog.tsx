import { useEffect, useRef, useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { SelectField } from "@/components/field";
import { CardHeading } from "@/components/panel-heading";
import type { Shift } from "@/data/salon";
import { formatTime, type TimeRange } from "@/lib/time";

const HOUR = 60;

type ShiftDialogProps = {
  title: string;
  opening: TimeRange;
  shift: Shift;
  onSave: (shift: Shift) => void;
  onClose: () => void;
};

export function ShiftDialog({ title, opening, shift, onSave, onClose }: ShiftDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [range, setRange] = useState(shift ?? opening);
  const fullHours = Array.from(
    { length: (opening.end - opening.start) / HOUR + 1 },
    (_, index) => opening.start + index * HOUR,
  );

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function changeStart(start: number) {
    setRange({ start, end: Math.max(range.end, start + HOUR) });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(range);
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-[min(420px,calc(100%-32px))] rounded-[10px] bg-white p-6 text-ink backdrop:bg-wall/60"
    >
      <form onSubmit={submit} className="flex flex-col gap-[18px]">
        <CardHeading>{title}</CardHeading>
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="Od"
            value={range.start}
            onChange={(event) => changeStart(Number(event.target.value))}
          >
            {fullHours.slice(0, -1).map((hour) => (
              <option key={hour} value={hour}>
                {formatTime(hour)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Do"
            value={range.end}
            onChange={(event) => setRange({ ...range, end: Number(event.target.value) })}
          >
            {fullHours.filter((hour) => hour > range.start).map((hour) => (
              <option key={hour} value={hour}>
                {formatTime(hour)}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={`${buttonClass({ variant: "wall" })} flex-1`}>
            Zapisz zmianę
          </button>
          {shift && (
            <button
              type="button"
              onClick={() => onSave(null)}
              className={buttonClass({ variant: "quiet" })}
            >
              Daj wolne
            </button>
          )}
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className={buttonClass({ variant: "quiet" })}
          >
            Anuluj
          </button>
        </div>
      </form>
    </dialog>
  );
}
