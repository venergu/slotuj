import type { Dispatch } from "react";
import type { StaffId } from "@/data/salon";
import type { Moment } from "@/lib/clock";
import type { IsoDate } from "@/lib/dates";
import { formatDuration, formatRange, formatTime, type TimeRange } from "@/lib/time";
import { breakOn, dayOffLabel, shiftOn, teamOn, type SalonPlan } from "../salon/plan";
import type { CalendarAction } from "./calendar-state";
import type { Change } from "./changes";
import type { Visit } from "./visit";
import { boardFrame, findObstacle, freeGaps, isFinished, moveTo } from "./planner";
import { useVisitDrag } from "./use-visit-drag";

const PX_PER_MINUTE = 774 / 540;

const TIME_COLUMN = 64;
const STAFF_COLUMN = 190;

const block = "absolute mx-1 px-3";

type Board = { frame: TimeRange; staffIds: readonly StaffId[] };

function place({ frame, staffIds }: Board, staffId: StaffId, { start, end }: TimeRange) {
  const width = 100 / staffIds.length;

  return {
    left: `${staffIds.indexOf(staffId) * width}%`,
    width: `calc(${width}% - 8px)`,
    top: (start - frame.start) * PX_PER_MINUTE,
    height: (end - start) * PX_PER_MINUTE - 2,
  };
}

type BoardDay = { plan: SalonPlan; frame: TimeRange; date: IsoDate };

function closedBlocks({ plan, frame, date }: BoardDay, staffId: StaffId) {
  const shift = shiftOn(plan, staffId, date);
  const pause = breakOn(plan, staffId, date);

  if (!shift) return [{ range: frame, label: dayOffLabel(plan, staffId, date) }];

  return [
    { range: { start: frame.start, end: shift.start }, label: `Od ${formatTime(shift.start)}` },
    { range: { start: shift.end, end: frame.end }, label: `Do ${formatTime(shift.end)}` },
    ...(pause ? [{ range: pause, label: "Przerwa" }] : []),
  ].filter(({ range }) => range.end > range.start);
}

type DayBoardProps = {
  plan: SalonPlan;
  date: IsoDate;
  visits: readonly Visit[];
  now: Moment;
  selectedId: string | null;
  dispatch: Dispatch<CalendarAction>;
  onChange: (change: Change) => void;
};

export function DayBoard(props: DayBoardProps) {
  const { plan, date, visits, now, selectedId, dispatch, onChange } = props;
  const frame = boardFrame(plan, visits);
  const team = teamOn(plan, date);
  const staffIds = team.map(({ id }) => id);
  const board = { frame, staffIds };
  const boardHeight = (frame.end - frame.start) * PX_PER_MINUTE;
  const hours = Array.from(
    { length: Math.floor((frame.end - frame.start) / 60) + 1 },
    (_, index) => frame.start + index * 60,
  );
  const toTop = (minutes: number) => (minutes - frame.start) * PX_PER_MINUTE;

  const { drag, gridRef, beginDrag } = useVisitDrag({ ...board, onDrop: (drop) => {
    const visit = visits.find(({ id }) => id === drop.id);
    const moved = visit?.staffId !== drop.staffId || visit.start !== drop.start;

    if (moved) onChange({ kind: "move", ...drop });
  } });
  const isToday = date === now.date && now.minute >= frame.start && now.minute <= frame.end;

  return (
    <div className="min-w-0 flex-[999_1_620px] overflow-x-auto rounded-[10px] bg-white">
      <div className="pr-4 pb-5" style={{ minWidth: TIME_COLUMN + staffIds.length * STAFF_COLUMN }}>
        <div
          className="grid h-16 items-center"
          style={{
            gridTemplateColumns: `${TIME_COLUMN}px ${"minmax(0, 1fr) ".repeat(staffIds.length)}`,
          }}
        >
          <span />
          {team.map(({ id: staffId, name }) => {
            const shift = shiftOn(plan, staffId, date);

            return (
              <div key={staffId} className="flex items-baseline gap-2.5 px-2.5">
                <strong className="text-[18px]">{name}</strong>
                <span className="text-[15px] text-muted">
                  {shift
                    ? formatRange(shift)
                    : dayOffLabel(plan, staffId, date).toLowerCase()}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-[64px_minmax(0,1fr)]">
          <div className="relative" style={{ height: boardHeight }}>
            {hours.map((hour) => (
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
                style={{ top: toTop(now.minute) }}
                className="absolute right-2 -translate-y-1/2 rounded-sm bg-now px-1.5 py-0.5 text-[14px] font-bold text-white tabular-nums"
              >
                {formatTime(now.minute)}
              </span>
            )}
          </div>

          <div ref={gridRef} className="relative" style={{ height: boardHeight }}>
            {hours.map((hour) => (
              <div
                key={hour}
                aria-hidden="true"
                style={{ top: toTop(hour) }}
                className="absolute inset-x-0 h-px bg-line-soft"
              />
            ))}

            {staffIds.flatMap((staffId) =>
              closedBlocks({ plan, frame, date }, staffId).map(({ range, label }) => (
                <div
                  key={`${staffId}-${label}`}
                  style={place(board, staffId, range)}
                  className={`${block} stripes flex items-center rounded-sm text-[14px] text-[#44534f]`}
                >
                  {label}
                </div>
              )),
            )}

            {staffIds.flatMap((staffId) =>
              freeGaps(plan, visits, date, staffId, now).map((gap) => (
                <button
                  key={`${staffId}-${gap.start}`}
                  type="button"
                  onClick={() => dispatch({ type: "startNew", staffId, gap })}
                  style={place(board, staffId, gap)}
                  className={`${block} rounded-[12px_12px_3px_3px] bg-lamp text-left text-[15px] font-semibold hover:bg-lamp-bright`}
                >
                  Wolne {formatDuration(gap.end - gap.start)}
                </button>
              )),
            )}

            {visits.map((visit) => {
              const isDragged = drag?.id === visit.id;
              const shown = isDragged ? moveTo(visit, drag) : visit;

              return (
                <VisitBlock
                  key={visit.id}
                  board={board}
                  visit={shown}
                  finished={isFinished(shown, now)}
                  selected={visit.id === selectedId}
                  dragged={isDragged}
                  blocked={isDragged && findObstacle(plan, visits, shown) !== null}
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
                style={{ top: toTop(now.minute) }}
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
  board: Board;
  visit: Visit;
  finished: boolean;
  selected: boolean;
  dragged: boolean;
  blocked: boolean;
  onPointerDown: (event: React.PointerEvent) => void;
  onClick: () => void;
};

function visitColors({ finished, selected, blocked }: VisitBlockProps): string {
  if (blocked) return "border-alarm bg-alarm-soft text-alarm-ink";
  if (selected) return "border-wall bg-wall text-white";
  if (finished) return "border-line bg-white text-muted";

  return "border-booked bg-booked text-ink";
}

function VisitBlock(props: VisitBlockProps) {
  const { board, visit, selected, dragged, blocked, onPointerDown, onClick } = props;
  const { serviceName } = visit;
  const description = visit.depositPaid ? serviceName : `${serviceName}, bez zaliczki`;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onPointerDown={onPointerDown}
      onClick={onClick}
      style={place(board, visit.staffId, visit)}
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
