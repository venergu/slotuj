import { useState } from "react";
import { dayOfMonth, formatDayMonth, formatMonth, weekdayOf, type IsoDate, type Month } from "@/lib/dates";
import { countVisits, formatAmount } from "@/lib/polish";
import type { DayRevenue } from "./revenue";

const CHART_HEIGHT = 220;

type RevenueChartProps = { month: Month; days: readonly DayRevenue[] };

function axisStep(highest: number): number {
  if (highest > 8000) return 5000;
  if (highest > 2000) return 1000;
  if (highest > 1000) return 500;

  return 250;
}

export function RevenueChart({ month, days }: RevenueChartProps) {
  const [hoveredDay, setHoveredDay] = useState<IsoDate | null>(null);

  const total = days.reduce((sum, { revenue }) => sum + revenue, 0);
  const best = days.reduce((top, day) => (day.revenue > top.revenue ? day : top));
  const step = axisStep(best.revenue);
  const axisTop = Math.max(step, Math.ceil(best.revenue / step) * step);
  const ticks = Array.from({ length: axisTop / step + 1 }, (_, index) => index * step);
  const toHeight = (amount: number) => (amount / axisTop) * CHART_HEIGHT;

  const shown = days.find(({ date }) => date === hoveredDay) ?? best;
  const shownLabel = `${weekdayOf(shown.date).name} ${formatDayMonth(shown.date)}`;
  const columns = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };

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
          aria-label={`Przychód dzień po dniu, ${formatMonth(month)}`}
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
          <div className="absolute inset-0 grid" style={columns}>
            {days.map(({ date, revenue }) => (
              <div
                key={date}
                onMouseEnter={() => setHoveredDay(date)}
                onMouseLeave={() => setHoveredDay(null)}
                className="flex items-end justify-center"
              >
                <div
                  style={{ height: toHeight(revenue) }}
                  className={`w-[min(24px,calc(100%-2px))] rounded-t-sm ${date === shown.date ? "bg-wall" : "bg-[#7fa39d]"}`}
                />
              </div>
            ))}
          </div>
        </div>
        <span />
        <div aria-hidden="true" className="grid" style={columns}>
          {days.map(({ date }) => (
            <span
              key={date}
              className="text-center text-[13px] whitespace-nowrap text-muted tabular-nums"
            >
              {dayOfMonth(date) % 7 === 1 && dayOfMonth(date)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
