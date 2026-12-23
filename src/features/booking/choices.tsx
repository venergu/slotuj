import { SERVICE_IDS, SERVICES, STAFF, STAFF_IDS, type ServiceId } from "@/data/salon";
import type { StaffChoice } from "./availability";

const STAFF_CHOICES: readonly StaffChoice[] = ["any", ...STAFF_IDS];

const base =
  "rounded-lg border-[1.5px] px-[18px] text-left hover:border-wall motion-safe:transition-[background-color,box-shadow]";

function choiceClass(selected: boolean): string {
  return `${base} ${selected ? "border-wall bg-wall text-white" : "border-line bg-white text-ink"}`;
}

type ServiceChoicesProps = { selected: ServiceId; onSelect: (serviceId: ServiceId) => void };

export function ServiceChoices({ selected, onSelect }: ServiceChoicesProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[18px] font-bold">Co robimy?</h2>
      <div className="flex flex-col gap-2">
        {SERVICE_IDS.map((serviceId) => {
          const service = SERVICES[serviceId];
          const isSelected = serviceId === selected;

          return (
            <button
              key={serviceId}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(serviceId)}
              className={`${choiceClass(isSelected)} flex min-h-16 items-center justify-between gap-4 py-2.5`}
            >
              <span className="flex flex-col">
                <span className="text-[17px] font-semibold">{service.name}</span>
                <span className={`text-[14px] ${isSelected ? "text-hush" : "text-muted"}`}>
                  {service.minutes} min
                </span>
              </span>
              <span className="display text-[20px] whitespace-nowrap">{service.price} zł</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

type StaffChoicesProps = { selected: StaffChoice; onSelect: (staffChoice: StaffChoice) => void };

export function StaffChoices({ selected, onSelect }: StaffChoicesProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[18px] font-bold">U kogo?</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
        {STAFF_CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={choice === selected}
            onClick={() => onSelect(choice)}
            className={`${choiceClass(choice === selected)} min-h-13 py-2 font-semibold`}
          >
            {choice === "any" ? "Ktokolwiek" : STAFF[choice].name}
          </button>
        ))}
      </div>
    </section>
  );
}
