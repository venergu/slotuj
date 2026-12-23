import { type Shift, type StaffId } from "@/data/salon";
import { formatShortDay, type IsoDate } from "@/lib/dates";
import { countHours, countPeople } from "@/lib/polish";
import { formatRange, type TimeRange } from "@/lib/time";
import {
  dayFrame,
  dayOffLabel,
  hasLeft,
  isOnLeave,
  openingOn,
  shiftOn,
  teamOn,
  type SalonPlan,
  type TeamMember,
} from "../salon/plan";

type ShiftOpener = (staffId: StaffId, date: IsoDate) => void;

const windowClass =
  "h-28 rounded-[14px_14px_3px_3px] text-left hover:shadow-[0_0_0_3px_var(--color-lamp)]";

const dayOffClass = `${windowClass} flex items-start bg-white/10 p-3.5 font-semibold text-hush`;

const hoursOf = (shift: Shift) => (shift ? (shift.end - shift.start) / 60 : 0);

type WeekGridProps = {
  plan: SalonPlan;
  dates: readonly IsoDate[];
  onEdit: ShiftOpener;
};

export function WeekGrid({ plan, dates, onEdit }: WeekGridProps) {
  return (
    <div className="overflow-x-auto rounded-sm bg-wall text-white">
      <div className="grid min-w-[940px] grid-cols-[170px_repeat(6,minmax(0,1fr))] items-center gap-3 px-6 pt-[18px] pb-5">
        <span />
        {dates.map((date) => (
          <strong key={date} className="pl-0.5 text-[17px]">
            {formatShortDay(date)}
          </strong>
        ))}

        {teamOn(plan, dates[0]).map((member) => (
          <StaffRow key={member.id} plan={plan} member={member} dates={dates} onEdit={onEdit} />
        ))}

        <span className="text-hush">Na zmianie</span>
        {dates.map((date) => (
          <span key={date} className="pl-0.5 font-semibold">
            {countPeople(plan.team.filter(({ id }) => shiftOn(plan, id, date)).length)}
          </span>
        ))}
      </div>
    </div>
  );
}

type StaffRowProps = WeekGridProps & { member: TeamMember };

function StaffRow({ plan, member, dates, onEdit }: StaffRowProps) {
  const { id: staffId, name } = member;
  const weekHours = dates.reduce(
    (total, date) => total + hoursOf(shiftOn(plan, staffId, date)),
    0,
  );

  return (
    <>
      <div className="flex flex-col">
        <strong className="text-[18px]">{name}</strong>
        <span className="text-hush">{countHours(weekHours)}</span>
      </div>
      {dates.map((date) => {
        const shift = shiftOn(plan, staffId, date);
        const isFixed =
          hasLeft(member, date) || !openingOn(plan, date) || isOnLeave(plan, staffId, date);
        const day = `${name}, ${formatShortDay(date)}`;

        if (isFixed) {
          return (
            <span key={date} className={`${dayOffClass} hover:shadow-none`}>
              {dayOffLabel(plan, staffId, date)}
            </span>
          );
        }

        if (!shift) {
          return (
            <button
              key={date}
              type="button"
              aria-label={`${day}: wolne, dodaj zmianę`}
              onClick={() => onEdit(staffId, date)}
              className={dayOffClass}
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
            onClick={() => onEdit(staffId, date)}
            className={`${windowClass} flex flex-col justify-between bg-white px-3.5 pt-3.5 pb-3 text-ink`}
          >
            <span className="flex flex-col leading-[1.2]">
              <strong className="display text-[22px] tracking-[-0.02em] whitespace-nowrap">
                {shift.start / 60} do {shift.end / 60}
              </strong>
              <span className="text-[14px] text-muted">{countHours(hoursOf(shift))}</span>
            </span>
            <ShiftBar shift={shift} frame={dayFrame(plan)} />
          </button>
        );
      })}
    </>
  );
}

type ShiftBarProps = { shift: TimeRange; frame: TimeRange };

function ShiftBar({ shift, frame }: ShiftBarProps) {
  const dayLength = frame.end - frame.start;

  return (
    <span aria-hidden="true" className="relative block h-2 rounded-xs bg-line-soft">
      <span
        style={{
          left: `${((shift.start - frame.start) / dayLength) * 100}%`,
          width: `${((shift.end - shift.start) / dayLength) * 100}%`,
        }}
        className="absolute inset-y-0 rounded-xs bg-wall"
      />
    </span>
  );
}
