"use client";

import type { Dispatch } from "react";
import { buttonClass } from "@/components/button";
import { Notice } from "@/components/notice";
import { PanelHeading } from "@/components/panel-heading";
import { SERVICES, STAFF_IDS, TODAY, WEEK } from "@/data/salon";
import { formatLongDay, formatShortDay, type IsoDate } from "@/lib/dates";
import { countVisits, formatAmount } from "@/lib/polish";
import { formatDuration } from "@/lib/time";
import type { CalendarAction, Panel } from "./calendar-state";
import type { Change } from "./changes";
import { DayBoard } from "./day-board";
import type { Visit } from "./visit";
import { freeGaps } from "./planner";
import { useCalendar } from "./use-calendar";
import { NewVisitForm, VisitDetails } from "./visit-panels";

type CalendarScreenProps = { visits: readonly Visit[] };

export function CalendarScreen({ visits: savedVisits }: CalendarScreenProps) {
  const { state, dispatch, change, undo } = useCalendar(savedVisits);
  const { date, panel, message } = state;
  const undoChange = message?.kind === "done" ? message.undo : null;
  const visits = state.visits.filter((visit) => visit.date === date);

  return (
    <>
      <PanelHeading title={formatLongDay(date)}>
        <div className="flex flex-wrap gap-1.5">
          {WEEK.map((day) => (
            <button
              key={day}
              type="button"
              aria-pressed={day === date}
              onClick={() => dispatch({ type: "showDay", date: day })}
              className={`min-h-12 min-w-[74px] rounded-lg px-3 font-bold ${day === date ? "bg-wall text-white" : "bg-white"}`}
            >
              {formatShortDay(day)}
            </button>
          ))}
        </div>
      </PanelHeading>

      <div className="flex flex-wrap items-start gap-6">
        <DayBoard
          date={date}
          visits={visits}
          selectedId={panel.kind === "visit" ? panel.id : null}
          dispatch={dispatch}
          onChange={change}
        />
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <DaySummary date={date} visits={visits} />
          <SidePanel
            date={date}
            panel={panel}
            visits={visits}
            dispatch={dispatch}
            onChange={change}
          />
          <div role="status">
            {message && (
              <Notice
                tone={message.kind === "done" ? "good" : "bad"}
                action={
                  undoChange && (
                    <button
                      type="button"
                      onClick={() => undo(undoChange)}
                      className={buttonClass({ variant: "quiet" })}
                    >
                      Cofnij
                    </button>
                  )
                }
              >
                {message.text}
              </Notice>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

type DayProps = { date: IsoDate; visits: readonly Visit[] };

function describeFreeTime({ date, visits }: DayProps): string {
  if (date < TODAY) return "Dzień zakończony";

  const freeMinutes = STAFF_IDS.flatMap((staffId) => freeGaps(visits, date, staffId)).reduce(
    (total, { start, end }) => total + end - start,
    0,
  );

  if (freeMinutes === 0) return "Wszystko zajęte";

  return `${date === TODAY ? "Do końca dnia wolne" : "Wolne"} ${formatDuration(freeMinutes)}`;
}

function DaySummary({ date, visits }: DayProps) {
  const revenue = visits.reduce((total, visit) => total + SERVICES[visit.serviceId].price, 0);

  return (
    <section className="flex flex-col gap-1.5 rounded-[10px] bg-wall p-5 text-white">
      <span className="display text-[40px] leading-none tracking-[-0.03em]">
        {formatAmount(revenue)} zł
      </span>
      <span className="text-hush-strong">{countVisits(visits.length)} tego dnia</span>
      <span className="font-semibold text-lamp">{describeFreeTime({ date, visits })}</span>
    </section>
  );
}

type SidePanelProps = {
  date: IsoDate;
  panel: Panel;
  visits: readonly Visit[];
  dispatch: Dispatch<CalendarAction>;
  onChange: (change: Change) => void;
};

function SidePanel({ date, panel, visits, dispatch, onChange }: SidePanelProps) {
  if (panel.kind === "new") {
    return (
      <NewVisitForm date={date} draft={panel.draft} dispatch={dispatch} onChange={onChange} />
    );
  }

  const visit = panel.kind === "visit" && visits.find(({ id }) => id === panel.id);

  if (visit) return <VisitDetails visit={visit} onChange={onChange} />;

  return (
    <p className="rounded-[10px] bg-white p-5">
      Kliknij wizytę, żeby ją zmienić, albo żółte okienko, żeby kogoś wpisać.
    </p>
  );
}
