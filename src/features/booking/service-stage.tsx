import type { Dispatch } from "react";
import type { BookingAction, BookingState } from "./booking-state";
import { StageFrame } from "./stage-frame";

type ServiceStageProps = { state: BookingState; dispatch: Dispatch<BookingAction> };

export function ServiceStage({ state, dispatch }: ServiceStageProps) {
  return (
    <StageFrame heading="Co robimy?" lead="Wybierz usługę, a potem osobę i godzinę.">
      <ul className="grid gap-2.5 md:grid-cols-2">
        {state.offer.services.map((service) => {
          const isChosen = state.serviceChosen && service.id === state.service.id;

          return (
            <li key={service.id} className="flex">
              <button
                type="button"
                aria-pressed={isChosen}
                onClick={() => dispatch({ type: "chooseService", service })}
                className={`flex min-h-[76px] flex-1 items-center justify-between gap-4 rounded-lg border-[1.5px] px-5 py-3 text-left hover:border-wall motion-safe:transition-colors ${isChosen ? "border-wall bg-wall text-white" : "border-line bg-white"}`}
              >
                <span className="flex flex-col">
                  <span className="text-[18px] font-semibold">{service.name}</span>
                  <span className={isChosen ? "text-hush" : "text-muted"}>
                    {service.minutes} min
                  </span>
                </span>
                <span className="display text-[24px] whitespace-nowrap">{service.price} zł</span>
              </button>
            </li>
          );
        })}
      </ul>
    </StageFrame>
  );
}
