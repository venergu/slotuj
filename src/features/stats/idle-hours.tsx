import { Fragment } from "react";
import { CardHeading } from "@/components/panel-heading";
import { WEEK } from "@/data/salon";
import { weekdayIndex, weekdayOf } from "@/lib/dates";
import { idlePercent, type PastVisit, type WorkedHour } from "./december";

const HOURS = [10, 11, 12, 13, 14, 15, 16, 17, 18];

type IdleHoursProps = {
  visits: readonly PastVisit[];
  workedHours: readonly WorkedHour[];
};

function idleColors(percent: number): string {
  if (percent < 10) return "bg-[#23423f] text-white";
  if (percent < 25) return "bg-[#4a5f3e] text-white";
  if (percent < 40) return "bg-[#c29f36] text-ink";

  return "bg-lamp text-ink";
}

export function IdleHours({ visits, workedHours }: IdleHoursProps) {
  return (
    <section className="flex min-w-0 flex-[1.4_1_min(520px,100%)] flex-col gap-[18px] rounded-sm bg-wall px-7 py-6 text-white">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <CardHeading>Kiedy świecimy pustkami</CardHeading>
        <span className="text-hush">Im jaśniej, tym więcej wolnego czasu</span>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[520px] grid-cols-[44px_repeat(9,minmax(0,1fr))] items-center gap-1.5">
          <span />
          {HOURS.map((hour) => (
            <span key={hour} className="text-center text-[14px] text-hush">
              {hour}
            </span>
          ))}
          {WEEK.map((date) => {
            const { name, short } = weekdayOf(date);
            const weekday = weekdayIndex(date);

            return (
              <Fragment key={date}>
                <span className="font-semibold">{short}</span>
                {HOURS.map((hour) => {
                  const percent = idlePercent({ visits, workedHours, weekday, hour });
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
