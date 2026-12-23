import { Fragment } from "react";
import { CardHeading } from "@/components/panel-heading";
import type { OpeningHours } from "@/data/salon";
import { addDays, weekdayIndex, weekdayOf, workWeekOf } from "@/lib/dates";
import { dayFrame } from "../salon/plan";
import { idlePercent, type PastVisit, type WorkTime } from "./revenue";

const MONDAY = "2024-01-01";
const WEEK = workWeekOf(MONDAY);
const SUNDAY = addDays(MONDAY, 6);

type IdleHoursProps = {
  visits: readonly PastVisit[];
  working: readonly WorkTime[];
  opening: OpeningHours;
};

function idleColors(percent: number): string {
  if (percent < 10) return "bg-[#23423f] text-white";
  if (percent < 25) return "bg-[#4a5f3e] text-white";
  if (percent < 40) return "bg-[#c29f36] text-ink";

  return "bg-lamp text-ink";
}

export function IdleHours({ visits, working, opening }: IdleHoursProps) {
  const { start, end } = dayFrame({ opening });
  const firstHour = Math.floor(start / 60);
  const hours = Array.from(
    { length: Math.ceil(end / 60) - firstHour },
    (_, index) => firstHour + index,
  );
  const days = opening.sunday ? [...WEEK, SUNDAY] : WEEK;

  return (
    <section className="flex min-w-0 flex-[1.4_1_min(520px,100%)] flex-col gap-[18px] rounded-sm bg-wall px-7 py-6 text-white">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <CardHeading>Kiedy świecimy pustkami</CardHeading>
        <span className="text-hush">Im jaśniej, tym więcej wolnego czasu</span>
      </div>
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[520px] items-center gap-1.5"
          style={{ gridTemplateColumns: `44px repeat(${hours.length}, minmax(0, 1fr))` }}
        >
          <span />
          {hours.map((hour) => (
            <span key={hour} className="text-center text-[14px] text-hush">
              {hour}
            </span>
          ))}
          {days.map((date) => {
            const { name, short } = weekdayOf(date);
            const weekday = weekdayIndex(date);

            return (
              <Fragment key={date}>
                <span className="font-semibold">{short}</span>
                {hours.map((hour) => {
                  const percent = idlePercent({ visits, working, weekday, hour });
                  const summary =
                    percent === null ? "nikt nie pracuje" : `${percent}% wolnego czasu`;
                  const label = `${name}, ${hour}:00: ${summary}`;

                  return (
                    <div
                      key={hour}
                      role="img"
                      aria-label={label}
                      title={label}
                      className={`flex h-10 items-center justify-center rounded-[7px_7px_2px_2px] text-[14px] font-semibold tabular-nums ${percent === null ? "" : idleColors(percent)}`}
                    >
                      {percent !== null && `${percent}%`}
                    </div>
                  );
                })}
              </Fragment>
            );
          })}
        </div>
      </div>
    </section>
  );
}
