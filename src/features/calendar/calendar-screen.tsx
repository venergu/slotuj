"use client";

import type { Route } from "next";
import Link from "next/link";
import type { Dispatch, ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { Notice } from "@/components/notice";
import { PanelHeading } from "@/components/panel-heading";
import type { Moment } from "@/lib/clock";
import {
  addDays,
  formatLongDay,
  formatShortDay,
  mondayOf,
  workWeekOf,
  type IsoDate,
} from "@/lib/dates";
import { countVisits, formatAmount } from "@/lib/polish";
import { formatDuration } from "@/lib/time";
import { useClock } from "@/lib/use-clock";
import { teamOn, type SalonPlan } from "../salon/plan";
import { WaitingClients } from "../waitlist/waiting-clients";
import type { WaitingDay } from "../waitlist/waiting-day";
import type { CalendarAction, CalendarStart, Panel } from "./calendar-state";
import type { Change } from "./changes";
import { DayBoard } from "./day-board";
import type { Visit } from "./visit";
import { freeGaps } from "./planner";
import { useCalendar } from "./use-calendar";
import { NewVisitForm, VisitDetails } from "./visit-panels";

type CalendarScreenProps = { start: CalendarStart; waiting: readonly WaitingDay[] };

export function CalendarScreen({ start, waiting }: CalendarScreenProps) {
  const { state, dispatch, change, undo } = useCalendar(start);
  const now = useClock(start.now);
  const { plan, date, panel, message } = state;
  const monday = mondayOf(date);
  const waitingToday = waiting.find((day) => day.date === date);
  const undoChange = message?.kind === "done" ? message.undo : null;
  const visits = state.visits.filter((visit) => visit.date === date);

  return (
    <>
      <PanelHeading title={formatLongDay(date)}>
        <div className="flex flex-wrap gap-1.5">
          <WeekLink label="Poprzedni tydzień" monday={addDays(monday, -7)}>
            <path d="M12 4l-6 6 6 6" />
          </WeekLink>
          {workWeekOf(date).map((day) => (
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
          <WeekLink label="Następny tydzień" monday={addDays(monday, 7)}>
            <path d="M8 4l6 6-6 6" />
          </WeekLink>
        </div>
      </PanelHeading>

      {teamOn(plan, date).length === 0 && (
        <Notice
          tone="bad"
          action={
            <Link href="/panel/salon" className={buttonClass({ variant: "quiet" })}>
              Dodaj kogoś
            </Link>
          }
        >
          Nikogo nie ma jeszcze w zespole, więc kalendarz jest pusty.
        </Notice>
      )}

      <div className="flex flex-wrap items-start gap-6">
        <DayBoard
          plan={plan}
          date={date}
          visits={visits}
          now={now}
          selectedId={panel.kind === "visit" ? panel.id : null}
          dispatch={dispatch}
          onChange={change}
        />
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <DaySummary plan={plan} date={date} visits={visits} now={now} />
          <SidePanel
            plan={plan}
            date={date}
            panel={panel}
            visits={visits}
            now={now}
            dispatch={dispatch}
            onChange={change}
          />
          <div role="status" className="empty:hidden">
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
          {waitingToday && <WaitingClients {...waitingToday} />}
        </aside>
      </div>
    </>
  );
}

type WeekLinkProps = { label: string; monday: IsoDate; children: ReactNode };

function WeekLink({ label, monday, children }: WeekLinkProps) {
  return (
    <Link
      href={`/panel/kalendarz?dzien=${monday}` as Route}
      scroll={false}
      aria-label={label}
      className="flex min-h-12 w-11 items-center justify-center rounded-lg hover:bg-white"
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </Link>
  );
}

type DayProps = { plan: SalonPlan; date: IsoDate; visits: readonly Visit[]; now: Moment };

function describeFreeTime({ plan, date, visits, now }: DayProps): string {
  if (date < now.date) return "Dzień zakończony";

  const freeMinutes = plan.team
    .flatMap(({ id }) => freeGaps(plan, visits, date, id, now))
    .reduce((total, { start, end }) => total + end - start, 0);

  if (freeMinutes === 0) return "Wszystko zajęte";

  return `${date === now.date ? "Do końca dnia wolne" : "Wolne"} ${formatDuration(freeMinutes)}`;
}

function DaySummary({ plan, date, visits, now }: DayProps) {
  const revenue = visits.reduce((total, visit) => total + visit.price, 0);

  return (
    <section className="flex flex-col gap-1.5 rounded-[10px] bg-wall p-5 text-white">
      <span className="display text-[40px] leading-none tracking-[-0.03em]">
        {formatAmount(revenue)} zł
      </span>
      <span className="text-hush-strong">{countVisits(visits.length)} tego dnia</span>
      <span className="font-semibold text-lamp">
        {describeFreeTime({ plan, date, visits, now })}
      </span>
    </section>
  );
}

type SidePanelProps = {
  plan: SalonPlan;
  date: IsoDate;
  panel: Panel;
  visits: readonly Visit[];
  now: Moment;
  dispatch: Dispatch<CalendarAction>;
  onChange: (change: Change) => void;
};

function SidePanel(props: SidePanelProps) {
  const { plan, date, panel, visits, now, dispatch, onChange } = props;

  if (panel.kind === "new") {
    return (
      <NewVisitForm
        plan={plan}
        date={date}
        draft={panel.draft}
        dispatch={dispatch}
        onChange={onChange}
      />
    );
  }

  const visit = panel.kind === "visit" && visits.find(({ id }) => id === panel.id);

  if (visit) return <VisitDetails plan={plan} visit={visit} now={now} onChange={onChange} />;

  return (
    <p className="rounded-[10px] bg-white p-5">
      Kliknij wizytę, żeby ją zmienić, albo żółte okienko, żeby kogoś wpisać.
    </p>
  );
}
