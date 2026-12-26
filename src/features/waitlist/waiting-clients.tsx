import { countPeople } from "@/lib/polish";
import { describePart } from "./wait";
import type { WaitingDay } from "./waiting-day";

export function WaitingClients({ people, demands }: WaitingDay) {
  return (
    <section
      aria-labelledby="oczekujacy-heading"
      className="flex flex-col gap-3 rounded-[10px] bg-white p-5"
    >
      <h2 id="oczekujacy-heading" className="text-[18px] font-bold">
        Na okienko {people === 1 ? "czeka" : "czekają"} {countPeople(people)}
      </h2>
      <ul className="flex flex-col gap-2">
        {demands.map(({ part, serviceName, staffName, count }) => (
          <li key={[part, serviceName, staffName].join()}>
            <strong>{serviceName}</strong>, {staffName ?? "ktokolwiek"}
            {count > 1 && `, ${countPeople(count)}`}
            <span className="block text-[15px] text-muted">{describePart(part)}</span>
          </li>
        ))}
      </ul>
      <p className="text-[15px] text-muted">
        Gdy zwolnisz pasujące okienko, od razu pokaże się w Moich wizytach klienta.
      </p>
    </section>
  );
}
