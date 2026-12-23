import { useState } from "react";
import { formatDayMonth, weekdayOf } from "@/lib/dates";
import { countVisits, formatAmount } from "@/lib/polish";
import { decemberDate, type revenueByDay } from "./december";

const CHART_HEIGHT = 220;

type RevenueChartProps = { days: ReturnType<typeof revenueByDay> };

function axisStep(highest: number): number {
  if (highest > 2000) return 1000;
  if (highest > 1000) return 500;

  return 250;
}

export function RevenueChart({ days }: RevenueChartProps) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const total = days.reduce((sum, { revenue }) => sum + revenue, 0);
  const best = days.reduce((top, day) => (day.revenue > top.revenue ? day : top));
  const step = axisStep(best.revenue);
  const axisTop = Math.ceil(best.revenue / step) * step;
  const ticks = Array.from({ length: axisTop / step + 1 }, (_, index) => index * step);
  const toHeight = (amount: number) => (amount / axisTop) * CHART_HEIGHT;

  const shown = days.find(({ day }) => day === hoveredDay) ?? best;
  const shownDate = decemberDate(shown.day);
  const shownLabel = `${weekdayOf(shownDate).name} ${formatDayMonth(shownDate)}`;

  return (
    <section className="flex flex-col gap-5 rounded-[10px] bg-white px-7 py-6">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-[17px] font-semibold">Przychód</h2>
          <span className="display text-[72px] leading-[.95] tracking-[-0.04em]">
            {formatAmount(total)} zł
          </span>
        </div>
        <div className="flex min-h-12 flex-col items-end" aria-live="polite">
          <strong>{hoveredDay === null ? `Najlepszy dzień: ${shownLabel}` : shownLabel}</strong>
          <span className="text-muted">
            {shown.revenue
              ? `${formatAmount(shown.revenue)} zł, ${countVisits(shown.visits)}`
              : "Zamknięte lub wolne"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[52px_minmax(0,1fr)] gap-2">
        <div className="relative" style={{ height: CHART_HEIGHT }}>
          {ticks.map((tick) => (
            <span
              key={tick}
              style={{ bottom: toHeight(tick) }}
              className="absolute right-1 translate-y-1/2 text-[13px] text-muted tabular-nums"
            >
              {formatAmount(tick)}
            </span>
          ))}
        </div>
        <div
          role="img"
          aria-label="Przychód dzień po dniu w grudniu 2026"
          className="relative"
          style={{ height: CHART_HEIGHT }}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              style={{ bottom: toHeight(tick) }}
              className="absolute inset-x-0 h-px bg-line-soft"
            />
          ))}
          <div className="absolute inset-0 grid grid-cols-[repeat(31,minmax(0,1fr))]">
            {days.map(({ day, revenue }) => (
              <div
                key={day}
                onMouseEnter={() => setHoveredDay(day)}
                onMouseLeave={() => setHoveredDay(null)}
                className="flex items-end justify-center"
              >
                <div
                  style={{ height: toHeight(revenue) }}
                  className={`w-[min(24px,calc(100%-2px))] rounded-t-sm ${day === shown.day ? "bg-wall" : "bg-[#7fa39d]"}`}
                />
              </div>
            ))}
          </div>
        </div>
        <span />
        <div aria-hidden="true" className="grid grid-cols-[repeat(31,minmax(0,1fr))]">
          {days.map(({ day }) => (
            <span
              key={day}
              className="text-center text-[13px] whitespace-nowrap text-muted tabular-nums"
            >
              {day % 7 === 1 && day}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
