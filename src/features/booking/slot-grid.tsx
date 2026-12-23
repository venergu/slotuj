import { dayOfMonth, weekdayOf } from "@/lib/dates";
import {
  BOOKING_DAYS,
  findFreeStaff,
  isSameSlot,
  slotStarts,
  type Query,
  type Slot,
} from "./availability";
import { SlotWindow } from "./slot-window";

type SlotGridProps = { query: Query; chosen: Slot | null; onSelect: (slot: Slot) => void };

export function SlotGrid({ query, chosen, onSelect }: SlotGridProps) {
  const starts = slotStarts(query.offer, query.service);

  return (
    <div className="grid grid-cols-6 gap-[clamp(5px,1vw,10px)]">
      {BOOKING_DAYS.map((date) => (
        <div key={date} className="flex flex-col gap-1.5">
          <div className="flex flex-col items-center pb-2 leading-[1.15]">
            <span className="text-[14px] text-hush">{weekdayOf(date).short}</span>
            <span className="display text-[24px]">{dayOfMonth(date)}</span>
          </div>
          {starts.map((start) => {
            const slot = { date, start };

            return (
              <SlotWindow
                key={start}
                slot={slot}
                free={findFreeStaff(slot, query) !== null}
                selected={chosen !== null && isSameSlot(chosen, slot)}
                onSelect={onSelect}
                className="h-11 rounded-[7px_7px_2px_2px] text-[15px]"
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
