import type { Metadata } from "next";
import { StatsScreen } from "@/features/stats/stats-screen";
import { clock } from "@/lib/clock";
import { monthDates, monthIn, nextMonth, parseMonth, previousMonth } from "@/lib/dates";
import { loadPlan } from "@/server/salon";
import { requireOwner } from "@/server/session";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Statystyki przychodów" };

export default async function StatsPage({ searchParams }: PageProps<"/panel/statystyki">) {
  const { salonId } = await requireOwner();
  const { miesiac } = await searchParams;
  const today = clock().date;
  const thisMonth = monthIn(today);
  const asked = parseMonth(miesiac);
  const month = asked && asked <= thisMonth ? asked : previousMonth(thisMonth);
  const isCurrent = month === thisMonth;
  const before = isCurrent ? today : monthDates(nextMonth(month))[0];
  const dates = monthDates(month).filter((date) => date < before);
  const [plan, visits] = await Promise.all([
    loadPlan(salonId),
    loadVisits({ salonId, from: monthDates(month)[0], before }),
  ]);

  return (
    <StatsScreen
      key={month}
      month={month}
      dates={dates}
      previous={previousMonth(month)}
      next={isCurrent ? null : nextMonth(month)}
      plan={plan}
      visits={visits.map(({ date, staffId, serviceId, serviceName, start, end, price }) => ({
        date,
        staffId,
        serviceId,
        serviceName,
        start,
        end,
        price,
      }))}
    />
  );
}
