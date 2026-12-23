import { describe, expect, it } from "vitest";
import { BRZYTWA_PLAN } from "@/data/brzytwa";
import { demoHistory } from "@/data/demo-history";
import { monthDates } from "@/lib/dates";
import { idlePercent, revenueByDay, revenueByService, revenueOf, workTimes } from "./revenue";

const DEMO_HISTORY = demoHistory("2027-01-13");
const DECEMBER = monthDates("2026-12");
const PLAN = { ...BRZYTWA_PLAN, shiftChanges: DEMO_HISTORY.shiftChanges };
const visits = DEMO_HISTORY.visits.filter(({ date }) => date <= "2026-12-31");
const TUESDAY = "2026-12-01";
const MARTA = { date: TUESDAY, staffId: "marta", serviceId: "cut", price: 90 } as const;

describe("revenue", () => {
  it("adds up the same way by day and by service", () => {
    const total = revenueOf(visits);
    const sum = (rows: readonly { revenue: number }[]) =>
      rows.reduce((all, { revenue }) => all + revenue, 0);

    expect(sum(revenueByDay(visits, DECEMBER))).toBe(total);
    expect(sum(revenueByService(visits))).toBe(total);
  });

  it("uses the price from the visit and the newest name of a service", () => {
    const before = { ...MARTA, serviceName: "Strzyżenie", start: 600, end: 645 };
    const after = { ...before, serviceName: "Strzyżenie męskie", price: 100, start: 660, end: 705 };

    expect(revenueByService([before, after])).toEqual([
      { serviceId: "cut", name: "Strzyżenie męskie", revenue: 190, visits: 2 },
    ]);
  });

  it("shows days without visits as zero", () => {
    expect(revenueByDay(visits, DECEMBER)[24]).toEqual({
      date: "2026-12-25",
      revenue: 0,
      visits: 0,
    });
  });
});

describe("demo history", () => {
  it("has visits only when people work and are not on a break", () => {
    const working = DEMO_HISTORY.visits.map((visit) =>
      workTimes(PLAN, [visit.date]).some(
        ({ staffId, start, end }) =>
          staffId === visit.staffId && start <= visit.start && visit.end <= end,
      ),
    );

    expect(working).not.toContain(false);
  });
});

describe("idle hours", () => {
  const plan = { ...BRZYTWA_PLAN, team: BRZYTWA_PLAN.team.filter(({ id }) => id === "marta") };
  const working = workTimes(plan, [TUESDAY]);
  const visit = { ...MARTA, serviceName: "Strzyżenie", start: 600, end: 645 };
  const idleAt = (hour: number) => idlePercent({ visits: [visit], working, weekday: 2, hour });

  it("compares visits with the time people really work, without breaks", () => {
    expect(idleAt(10)).toBe(25);
    expect(idleAt(11)).toBe(100);
    expect(idleAt(13)).toBe(100);
    expect(idleAt(19)).toBeNull();
  });

  it("does not count a holiday as free time", () => {
    const holiday = workTimes(PLAN, ["2026-12-25"]);

    expect(holiday).toEqual([]);
  });
});
