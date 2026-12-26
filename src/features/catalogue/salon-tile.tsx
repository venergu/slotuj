import Link from "next/link";
import { addDays, formatLongDay, type IsoDate } from "@/lib/dates";
import { formatTime } from "@/lib/time";
import type { Slot } from "../booking/availability";
import { RatingLine } from "../reviews/stars";
import { CATEGORY_NAME } from "../salon/category";
import type { FoundSalon } from "./catalogue";

const SHOWN_SERVICES = 3;

function describeNearest({ date, start }: Slot, today: IsoDate): string {
  const time = formatTime(start);

  if (date === today) return `Dziś, ${time}`;
  if (date === addDays(today, 1)) return `Jutro, ${time}`;

  return `${formatLongDay(date)}, ${time}`;
}

export function SalonTile({ found, today }: { found: FoundSalon; today: IsoDate }) {
  const { card, services, first, asked } = found;
  const { salon, rating, windows } = card;
  const nearest = first?.nearest;

  return (
    <li className="group relative flex flex-col overflow-hidden rounded-[4px_4px_10px_10px] bg-white">
      <div aria-hidden="true" className="flex flex-col gap-2 bg-wall px-5 pt-6 pb-5">
        {windows.map((row, rowIndex) => (
          <div key={rowIndex} className="grid grid-cols-6 gap-2">
            {row.map((lit, dayIndex) => (
              <span
                key={dayIndex}
                className={`h-6 rounded-[6px_6px_2px_2px] ${lit ? "bg-lamp" : "bg-unlit"}`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-col gap-1">
          <h2 className="display text-[26px] leading-[1.1] tracking-[-0.02em]">
            <Link
              href={asked ? `/salon/${salon.id}?usluga=${asked.id}` : `/salon/${salon.id}`}
              className="group-hover:underline after:absolute after:inset-0"
            >
              {salon.name}
            </Link>
          </h2>
          <span className="text-muted">
            {CATEGORY_NAME[salon.category]}, {salon.street}, {salon.city}
          </span>
          {rating && <RatingLine rating={rating} />}
        </div>

        <ul className="flex flex-col gap-1">
          {services.slice(0, SHOWN_SERVICES).map(({ id, name, price }) => (
            <li key={id} className="flex justify-between gap-4">
              <span>{name}</span>
              <span className="font-semibold whitespace-nowrap tabular-nums">{price} zł</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-col border-t border-line-soft pt-4">
          <span className="text-[14px] text-muted">Najbliższy termin</span>
          <strong>{nearest ? describeNearest(nearest, today) : "Brak wolnych w najbliższych dniach"}</strong>
          {nearest && <span>{first.name}</span>}
        </div>
      </div>
    </li>
  );
}
