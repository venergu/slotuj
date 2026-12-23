import { formatRange } from "@/lib/time";
import type { Offer } from "./availability";

const DAYS = [
  { kind: "weekdays", label: "Poniedziałek do piątku" },
  { kind: "saturday", label: "Sobota" },
  { kind: "sunday", label: "Niedziela" },
] as const;

export function SalonDetails({ salon, team, opening }: Offer) {
  return (
    <section
      aria-label={`O salonie ${salon.name}`}
      className="mx-auto grid max-w-[1200px] gap-8 px-5 py-10 md:grid-cols-3 md:px-6"
    >
      <div className="flex flex-col gap-2">
        <h2 className="text-[18px] font-bold">O salonie</h2>
        <p className="max-w-[34em] text-pretty">{salon.about}</p>
        <p className="text-muted">
          {salon.street}, {salon.city}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <h2 className="text-[18px] font-bold">Godziny otwarcia</h2>
        <dl className="grid max-w-[340px] grid-cols-[1fr_auto] gap-x-6 gap-y-1">
          {DAYS.map(({ kind, label }) => {
            const hours = opening[kind];

            return (
              <div key={kind} className="contents">
                <dt>{label}</dt>
                <dd className="font-semibold tabular-nums">
                  {hours ? formatRange(hours) : "Zamknięte"}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
      <div className="flex flex-col gap-2">
        <h2 className="text-[18px] font-bold">Zespół</h2>
        <ul className="flex flex-col gap-1">
          {team.map(({ id, name }) => (
            <li key={id}>{name}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
