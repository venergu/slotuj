import type { StaffId } from "@/data/salon";
import { addDays, dayOfMonth, weekdayOf, workWeekOf, type IsoDate } from "@/lib/dates";
import { firstNameOf } from "@/lib/names";
import { countHours } from "@/lib/polish";
import { formatRange } from "@/lib/time";
import { breakOn, dayOffLabel, shiftOn, type SalonPlan } from "../salon/plan";
import { PhoneFrame } from "./phone-frame";
import { PlainCard } from "./plain-card";

type MyShiftsScreenProps = { name: string; staffId: StaffId; plan: SalonPlan; today: IsoDate };

export function MyShiftsScreen({ name, staffId, plan, today }: MyShiftsScreenProps) {
  const weeks = [
    { title: "Ten tydzień", dates: workWeekOf(today) },
    { title: "Następny tydzień", dates: workWeekOf(addDays(today, 7)) },
  ];

  return (
    <PhoneFrame name={name} title="Grafik" today={today}>
      <div className="flex flex-col gap-6 px-5 pb-6">
        {weeks.map(({ title, dates }) => (
          <section key={title} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-[18px] font-bold">{title}</h2>
              <span className="text-muted">{countHours(hoursIn(plan, staffId, dates))}</span>
            </div>
            <ul className="flex flex-col gap-2">
              {dates.map((date) => (
                <ShiftRow key={date} plan={plan} staffId={staffId} date={date} today={today} />
              ))}
            </ul>
          </section>
        ))}
        <p className="text-[14px] text-muted">
          Grafik układa właścicielka. {firstNameOf(name)}, jeśli coś się nie zgadza, daj znać w
          salonie.
        </p>
      </div>
    </PhoneFrame>
  );
}

function hoursIn(plan: SalonPlan, staffId: StaffId, dates: readonly IsoDate[]): number {
  return dates.reduce((total, date) => {
    const shift = shiftOn(plan, staffId, date);

    return shift ? total + (shift.end - shift.start) / 60 : total;
  }, 0);
}

type ShiftRowProps = Omit<MyShiftsScreenProps, "name"> & { date: IsoDate };

function ShiftRow({ plan, staffId, date, today }: ShiftRowProps) {
  const shift = shiftOn(plan, staffId, date);
  const pause = breakOn(plan, staffId, date);
  const isToday = date === today;

  return (
    <li className="grid grid-cols-[56px_1fr] items-center gap-3">
      <span className={`flex flex-col leading-[1.2] ${isToday ? "font-bold" : ""}`}>
        <span className="text-[14px]">{weekdayOf(date).short}</span>
        <span className="display text-[22px]">{dayOfMonth(date)}</span>
      </span>
      {shift ? (
        <PlainCard
          look={isToday ? "border-wall bg-wall text-white" : "border-line bg-white"}
          title={formatRange(shift)}
        >
          {pause ? `Przerwa ${formatRange(pause)}` : "Bez przerwy"}
        </PlainCard>
      ) : (
        <span className="px-4 py-[9px] text-muted">{dayOffLabel(plan, staffId, date)}</span>
      )}
    </li>
  );
}
