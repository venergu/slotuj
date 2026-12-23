import type { Dispatch } from "react";
import {
  BREAKS,
  NOW,
  OPENING,
  SERVICES,
  shiftOn,
  STAFF,
  STAFF_IDS,
  TODAY,
  type StaffId,
} from "@/data/salon";
import type { IsoDate } from "@/lib/dates";
import { formatDuration, formatRange, formatTime, type TimeRange } from "@/lib/time";
import type { CalendarAction } from "./calendar-state";
import type { Change } from "./changes";
import type { Visit } from "./visit";
import { findObstacle, freeGaps, isFinished, visitRange } from "./planner";
import { useVisitDrag } from "./use-visit-drag";

const BOARD_HEIGHT = 774;
const PX_PER_MINUTE = BOARD_HEIGHT / (OPENING.end - OPENING.start);
const HOURS = Array.from({ length: 10 }, (_, index) => OPENING.start + index * 60);

const block = "absolute mx-1 w-[calc(33.333%-8px)] px-3";

const toTop = (minutes: number) => (minutes - OPENING.start) * PX_PER_MINUTE;

function place(staffId: StaffId, { start, end }: TimeRange) {
  return {
    left: `${(STAFF_IDS.indexOf(staffId) * 100) / STAFF_IDS.length}%`,
    top: toTop(start),
    height: (end - start) * PX_PER_MINUTE - 2,
  };
}

function closedBlocks(staffId: StaffId, date: IsoDate) {
  const shift = shiftOn(staffId, date);

  if (!shift) return [{ range: OPENING, label: "Wolne" }];

  return [
    {
      range: { start: OPENING.start, end: shift.start },
      label: `Od ${formatTime(shift.start)}`,
    },
    { range: { start: shift.end, end: OPENING.end }, label: `Do ${formatTime(shift.end)}` },
    { range: BREAKS[staffId], label: "Przerwa" },
  ].filter(({ range }) => range.end > range.start);
}

type DayBoardProps = {
  date: IsoDate;
  visits: readonly Visit[];
  selectedId: string | null;
  dispatch: Dispatch<CalendarAction>;
  onChange: (change: Change) => void;
};

export function DayBoard({ date, visits, selectedId, dispatch, onChange }: DayBoardProps) {
  const { drag, gridRef, beginDrag } = useVisitDrag((drop) => {
    const visit = visits.find(({ id }) => id === drop.id);
    const moved = visit?.staffId !== drop.staffId || visit.start !== drop.start;

    if (moved) onChange({ kind: "move", ...drop });
  });
  const isToday = date === TODAY;

  return (
    <div className="min-w-0 flex-[999_1_620px] overflow-x-auto rounded-[10px] bg-white">
      <div className="min-w-[640px] pr-4 pb-5">
        <div className="grid h-16 grid-cols-[64px_repeat(3,minmax(0,1fr))] items-center">
          <span />
          {STAFF_IDS.map((staffId) => {
            const shift = shiftOn(staffId, date);

            return (
              <div key={staffId} className="flex items-baseline gap-2.5 px-2.5">
                <strong className="text-[18px]">{STAFF[staffId].name}</strong>
                <span className="text-[15px] text-muted">
                  {shift ? formatRange(shift) : "wolne"}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-[64px_minmax(0,1fr)]">
          <div className="relative" style={{ height: BOARD_HEIGHT }}>
            {HOURS.map((hour) => (
              <span
                key={hour}
                style={{ top: toTop(hour) }}
                className="absolute right-3 -translate-y-1/2 text-[14px] text-muted tabular-nums"
              >
                {formatTime(hour)}
              </span>
            ))}
            {isToday && (
              <span
                style={{ top: toTop(NOW) }}
                className="absolute right-2 -translate-y-1/2 rounded-sm bg-now px-1.5 py-0.5 text-[14px] font-bold text-white tabular-nums"
              >
                {formatTime(NOW)}
              </span>
            )}
          </div>

          <div ref={gridRef} className="relative" style={{ height: BOARD_HEIGHT }}>
            {HOURS.map((hour) => (
              <div
                key={hour}
                aria-hidden="true"
                style={{ top: toTop(hour) }}
                className="absolute inset-x-0 h-px bg-line-soft"
              />
            ))}

            {STAFF_IDS.flatMap((staffId) =>
              closedBlocks(staffId, date).map(({ range, label }) => (
                <div
                  key={`${staffId}-${label}`}
                  style={place(staffId, range)}
                  className={`${block} stripes flex items-center rounded-sm text-[14px] text-[#44534f]`}
                >
                  {label}
                </div>
              )),
            )}

            {STAFF_IDS.flatMap((staffId) =>
              freeGaps(visits, date, staffId).map((gap) => (
                <button
                  key={`${staffId}-${gap.start}`}
                  type="button"
                  onClick={() => dispatch({ type: "startNew", staffId, gap })}
                  style={place(staffId, gap)}
                  className={`${block} rounded-[12px_12px_3px_3px] bg-lamp text-left text-[15px] font-semibold hover:bg-lamp-bright`}
                >
                  Wolne {formatDuration(gap.end - gap.start)}
                </button>
              )),
            )}

            {visits.map((visit) => {
              const isDragged = drag?.id === visit.id;
              const shown = isDragged ? { ...visit, ...drag } : visit;

              return (
                <VisitBlock
                  key={visit.id}
                  visit={shown}
                  selected={visit.id === selectedId}
                  dragged={isDragged}
                  blocked={isDragged && findObstacle(visits, shown) !== null}
                  onPointerDown={(event) => {
                    dispatch({ type: "selectVisit", id: visit.id });
                    beginDrag(visit, event);
                  }}
                  onClick={() => dispatch({ type: "selectVisit", id: visit.id })}
                />
              );
            })}

            {isToday && (
              <div
                aria-hidden="true"
                style={{ top: toTop(NOW) }}
                className="pointer-events-none absolute right-0 -left-2 z-1 h-0.5 bg-now"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type VisitBlockProps = {
  visit: Visit;
  selected: boolean;
  dragged: boolean;
  blocked: boolean;
  onPointerDown: (event: React.PointerEvent) => void;
  onClick: () => void;
};

function visitColors({ visit, selected, blocked }: VisitBlockProps): string {
  if (blocked) return "border-alarm bg-alarm-soft text-alarm-ink";
  if (selected) return "border-wall bg-wall text-white";
  if (isFinished(visit)) return "border-line bg-white text-muted";

  return "border-booked bg-booked text-ink";
}

function VisitBlock(props: VisitBlockProps) {
  const { visit, selected, dragged, blocked, onPointerDown, onClick } = props;
  const service = SERVICES[visit.serviceId].name;
  const description = visit.depositPaid ? service : `${service}, bez zaliczki`;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onPointerDown={onPointerDown}
      onClick={onClick}
      style={place(visit.staffId, visitRange(visit))}
      className={`${block} flex cursor-grab! flex-col justify-center overflow-hidden rounded-md border-[1.5px] py-[3px] text-left leading-tight select-none active:cursor-grabbing! ${dragged ? "z-5 shadow-[0_10px_24px_rgb(18_48_46/0.35)]" : "z-2"} ${visitColors(props)}`}
    >
      <span className="text-[15px] font-bold whitespace-nowrap">
        {formatTime(visit.start)} {visit.client}
      </span>
      <span className="text-[13px] whitespace-nowrap">
        {blocked ? "Tu się nie zmieści" : description}
      </span>
    </button>
  );
}
