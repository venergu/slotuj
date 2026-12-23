import { OPENING, STAFF, STAFF_IDS, type Shift, type StaffId } from "@/data/salon";
import { formatShortDay, type IsoDate } from "@/lib/dates";
import { countHours, countPeople } from "@/lib/polish";
import { formatRange, type TimeRange } from "@/lib/time";

export type WeekShifts = Record<StaffId, readonly Shift[]>;

const DAY_LENGTH = OPENING.end - OPENING.start;
const windowClass =
  "h-28 rounded-[14px_14px_3px_3px] text-left hover:shadow-[0_0_0_3px_var(--color-lamp)]";

const hoursOf = (shift: Shift) => (shift ? (shift.end - shift.start) / 60 : 0);

type WeekGridProps = {
  dates: readonly IsoDate[];
  shifts: WeekShifts;
  onEdit: (staffId: StaffId, dayIndex: number) => void;
};

export function WeekGrid({ dates, shifts, onEdit }: WeekGridProps) {
  return (
    <div className="overflow-x-auto rounded-sm bg-wall text-white">
      <div className="grid min-w-[940px] grid-cols-[170px_repeat(6,minmax(0,1fr))] items-center gap-3 px-6 pt-[18px] pb-5">
        <span />
        {dates.map((date) => (
          <strong key={date} className="pl-0.5 text-[17px]">
            {formatShortDay(date)}
          </strong>
        ))}

        {STAFF_IDS.map((staffId) => (
          <StaffRow
            key={staffId}
            staffId={staffId}
            dates={dates}
            shifts={shifts[staffId]}
            onEdit={onEdit}
          />
        ))}

        <span className="text-hush">Na zmianie</span>
        {dates.map((date, dayIndex) => (
          <span key={date} className="pl-0.5 font-semibold">
            {countPeople(STAFF_IDS.filter((staffId) => shifts[staffId][dayIndex]).length)}
          </span>
        ))}
      </div>
    </div>
  );
}

type StaffRowProps = Pick<WeekGridProps, "dates" | "onEdit"> & {
  staffId: StaffId;
  shifts: readonly Shift[];
};

function StaffRow({ staffId, dates, shifts, onEdit }: StaffRowProps) {
  const { name } = STAFF[staffId];
  const weekHours = shifts.reduce((total, shift) => total + hoursOf(shift), 0);

  return (
    <>
      <div className="flex flex-col">
        <strong className="text-[18px]">{name}</strong>
        <span className="text-hush">{countHours(weekHours)}</span>
      </div>
      {dates.map((date, dayIndex) => {
        const shift = shifts[dayIndex];
        const day = `${name}, ${formatShortDay(date)}`;

        if (!shift) {
          return (
            <button
              key={date}
              type="button"
              aria-label={`${day}: wolne, dodaj zmianę`}
              onClick={() => onEdit(staffId, dayIndex)}
              className={`${windowClass} flex items-start bg-white/10 p-3.5 font-semibold text-hush`}
            >
              Wolne
            </button>
          );
        }

        return (
          <button
            key={date}
            type="button"
            aria-label={`${day}: ${formatRange(shift)}, zmień`}
            onClick={() => onEdit(staffId, dayIndex)}
            className={`${windowClass} flex flex-col justify-between bg-white px-3.5 pt-3.5 pb-3 text-ink`}
          >
            <span className="flex flex-col leading-[1.2]">
              <strong className="display text-[22px] tracking-[-0.02em] whitespace-nowrap">
                {shift.start / 60} do {shift.end / 60}
              </strong>
              <span className="text-[14px] text-muted">{countHours(hoursOf(shift))}</span>
            </span>
            <ShiftBar shift={shift} />
          </button>
        );
      })}
    </>
  );
}

function ShiftBar({ shift }: { shift: TimeRange }) {
  return (
    <span aria-hidden="true" className="relative block h-2 rounded-xs bg-line-soft">
      <span
        style={{
          left: `${((shift.start - OPENING.start) / DAY_LENGTH) * 100}%`,
          width: `${((shift.end - shift.start) / DAY_LENGTH) * 100}%`,
        }}
        className="absolute inset-y-0 rounded-xs bg-wall"
      />
    </span>
  );
}
