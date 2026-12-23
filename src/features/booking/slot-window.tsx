import { formatDayMonth, weekdayOf } from "@/lib/dates";
import { capitalize } from "@/lib/polish";
import { formatTime } from "@/lib/time";
import type { Slot } from "./availability";

type SlotWindowProps = {
  slot: Slot;
  free: boolean;
  selected: boolean;
  onSelect: (slot: Slot) => void;
  className: string;
};

export function SlotWindow({ slot, free, selected, onSelect, className }: SlotWindowProps) {
  if (!free) return <div aria-hidden="true" className={`bg-unlit ${className}`} />;

  const time = formatTime(slot.start);
  const day = `${capitalize(weekdayOf(slot.date).name)} ${formatDayMonth(slot.date)}`;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${day}, ${time}`}
      onClick={() => onSelect(slot)}
      className={`text-ink tabular-nums hover:shadow-[0_0_0_3px_rgb(255_255_255/0.55)] motion-safe:transition-[background-color,box-shadow] ${selected ? "bg-white font-bold" : "bg-lamp font-semibold"} ${className}`}
    >
      {time}
    </button>
  );
}
