"use client";

import { useState } from "react";
import { CardHeading, PanelHeading } from "@/components/panel-heading";
import { BRZYTWA_PLAN, SERVICES, TEAM_IDS } from "@/data/brzytwa";
import type { StaffId } from "@/data/salon";
import { firstNameOf } from "@/lib/names";
import { countVisits, formatAmount } from "@/lib/polish";
import { nameOf } from "../salon/plan";
import { DECEMBER, revenueByDay, revenueByService, type PastVisit } from "./december";
import { IdleHours } from "./idle-hours";
import { RevenueChart } from "./revenue-chart";

const FILTERS: readonly (StaffId | "all")[] = ["all", ...TEAM_IDS];

export function StatsScreen() {
  const [filter, setFilter] = useState<StaffId | "all">("all");
  const isShown = ({ staffId }: { staffId: StaffId }) => filter === "all" || staffId === filter;
  const visits = DECEMBER.visits.filter(isShown);
  const workedHours = DECEMBER.workedHours.filter(isShown);

  return (
    <div className="flex flex-col gap-6">
      <PanelHeading title="Grudzień 2026">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === filter}
              onClick={() => setFilter(option)}
              className={`min-h-11 rounded-lg px-[18px] font-bold ${option === filter ? "bg-wall text-white" : "bg-white"}`}
            >
              {option === "all" ? "Wszyscy" : firstNameOf(nameOf(BRZYTWA_PLAN.team, option))}
            </button>
          ))}
        </div>
      </PanelHeading>
      <RevenueChart key={filter} days={revenueByDay(visits)} />
      <div className="flex flex-wrap items-stretch gap-6">
        <TopServices visits={visits} />
        <IdleHours visits={visits} workedHours={workedHours} />
      </div>
    </div>
  );
}

function TopServices({ visits }: { visits: readonly PastVisit[] }) {
  const services = revenueByService(visits);
  const best = services[0].revenue;

  return (
    <section className="flex min-w-0 flex-[1_1_min(420px,100%)] flex-col gap-[18px] rounded-[10px] bg-white px-7 py-6">
      <CardHeading>Co zarabia</CardHeading>
      <div className="flex flex-1 flex-col justify-between gap-3.5">
        {services.map((service) => (
          <div key={service.serviceId} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3">
              <span className="font-semibold">{SERVICES[service.serviceId].name}</span>
              <span className="tabular-nums">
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
