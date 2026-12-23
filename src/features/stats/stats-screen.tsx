"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/button";
import { CardHeading, PanelHeading } from "@/components/panel-heading";
import type { StaffId } from "@/data/salon";
import { formatMonth, monthDates, type IsoDate, type Month } from "@/lib/dates";
import { firstNameOf } from "@/lib/names";
import { capitalize, countVisits, formatAmount } from "@/lib/polish";
import { teamOn, type SalonPlan } from "../salon/plan";
import { IdleHours } from "./idle-hours";
import { revenueByDay, revenueByService, workTimes, type PastVisit } from "./revenue";
import { RevenueChart } from "./revenue-chart";

type StatsScreenProps = {
  month: Month;
  dates: readonly IsoDate[];
  previous: Month;
  next: Month | null;
  plan: SalonPlan;
  visits: readonly PastVisit[];
};

export function StatsScreen({ month, dates, previous, next, plan, visits }: StatsScreenProps) {
  const [filter, setFilter] = useState<StaffId | "all">("all");
  const isShown = ({ staffId }: { staffId: StaffId }) => filter === "all" || staffId === filter;
  const shown = visits.filter(isShown);
  const options = [{ id: "all", name: "Wszyscy" }, ...teamOn(plan, monthDates(month)[0])];

  return (
    <div className="flex flex-col gap-6">
      <PanelHeading title={capitalize(formatMonth(month))}>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <nav aria-label="Miesiąc" className="flex gap-1.5">
            <MonthLink month={previous} />
            {next && <MonthLink month={next} />}
          </nav>
          <div className="flex flex-wrap gap-1.5">
            {options.map(({ id, name }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === filter}
                onClick={() => setFilter(id)}
                className={`min-h-11 rounded-lg px-[18px] font-bold ${id === filter ? "bg-wall text-white" : "bg-white"}`}
              >
                {firstNameOf(name)}
              </button>
            ))}
          </div>
        </div>
      </PanelHeading>
      {shown.length === 0 ? (
        <p className="rounded-[10px] bg-white px-7 py-6 text-[18px]">
          W tym miesiącu nie ma jeszcze zakończonych wizyt.
        </p>
      ) : (
        <>
          <RevenueChart
            key={`${month}-${filter}`}
            month={month}
            days={revenueByDay(shown, dates)}
          />
          <div className="flex flex-wrap items-stretch gap-6">
            <TopServices visits={shown} />
            <IdleHours
              visits={shown}
              working={workTimes(plan, dates).filter(isShown)}
              opening={plan.opening}
            />
          </div>
        </>
      )}
    </div>
  );
}

function MonthLink({ month }: { month: Month }) {
  return (
    <Link
      href={`/panel/statystyki?miesiac=${month}` as Route}
      className={buttonClass({ variant: "quiet" })}
    >
      {capitalize(formatMonth(month))}
    </Link>
  );
}

function TopServices({ visits }: { visits: readonly PastVisit[] }) {
  const services = revenueByService(visits);
  const best = Math.max(1, services[0].revenue);

  return (
    <section className="flex min-w-0 flex-[1_1_min(420px,100%)] flex-col gap-[18px] rounded-[10px] bg-white px-7 py-6">
      <CardHeading>Co zarabia</CardHeading>
      <div className="flex flex-1 flex-col justify-between gap-3.5">
        {services.map((service) => (
          <div key={service.serviceId} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3">
              <span className="font-semibold">{service.name}</span>
              <span className="text-right tabular-nums">
                {countVisits(service.visits)},{" "}
                <strong className="whitespace-nowrap">{formatAmount(service.revenue)} zł</strong>
              </span>
            </div>
            <div
              aria-hidden="true"
              style={{ width: `${Math.max(1, (service.revenue / best) * 100)}%` }}
              className="h-3.5 rounded-r-sm bg-wall"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
