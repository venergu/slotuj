import type { Dispatch } from "react";
import { freeSlots, whoPerforms, type StaffChoice } from "./availability";
import type { BookingAction, BookingState } from "./booking-state";
import { describeSlot } from "./reservation-text";
import { StageFrame } from "./stage-frame";

type StaffStageProps = { state: BookingState; dispatch: Dispatch<BookingAction> };

export function StaffStage({ state, dispatch }: StaffStageProps) {
  const { service } = state;
  const anyone: { id: StaffChoice; name: string } = { id: "any", name: "Ktokolwiek" };

  return (
    <StageFrame heading="U kogo?" lead={`${service.name}, ${service.minutes} min, ${service.price} zł`}>
      <ul className="grid gap-2.5 md:grid-cols-2">
        {[anyone, ...whoPerforms(state)].map(({ id, name }) => {
          const isChosen = state.staffChosen && id === state.staffChoice;
          const [nearest] = freeSlots({ ...state, staffChoice: id });

          return (
            <li key={id} className="flex">
              <button
                type="button"
                aria-pressed={isChosen}
                onClick={() => dispatch({ type: "chooseStaff", staffChoice: id })}
                className={`flex min-h-[76px] flex-1 flex-col justify-center rounded-lg border-[1.5px] px-5 py-3 text-left hover:border-wall motion-safe:transition-colors ${isChosen ? "border-wall bg-wall text-white" : "border-line bg-white"}`}
              >
                <span className="text-[18px] font-semibold">{name}</span>
                <span className={isChosen ? "text-hush" : "text-muted"}>
                  {nearest ? `Najbliżej: ${describeSlot(nearest)}` : "Brak wolnych okienek"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </StageFrame>
  );
}
