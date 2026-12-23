import type { Metadata } from "next";
import { TODAY } from "@/data/salon";
import { StatsScreen } from "@/features/stats/stats-screen";
import { monthDates, monthIn, nextMonth, parseMonth, previousMonth } from "@/lib/dates";
import { loadPlan } from "@/server/salon";
import { requireOwner } from "@/server/session";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Statystyki przychodów" };

const THIS_MONTH = monthIn(TODAY);

export default async function StatsPage({ searchParams }: PageProps<"/panel/statystyki">) {
  const { salonId } = await requireOwner();
  const { miesiac } = await searchParams;
  const asked = parseMonth(miesiac);
  const month = asked && asked <= THIS_MONTH ? asked : previousMonth(THIS_MONTH);
  const isCurrent = month === THIS_MONTH;
  const before = isCurrent ? TODAY : monthDates(nextMonth(month))[0];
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
