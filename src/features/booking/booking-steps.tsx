import { StepBar } from "@/components/step-bar";
import { firstNameOf } from "@/lib/names";
import { nameOf } from "../salon/plan";
import type { BookingState, Step } from "./booking-state";
import { describeSlot } from "./reservation-text";
import { BOOKING_LABELS, type Stage } from "./stage";

const POSITION: Record<Step["kind"], number> = {
  service: 0,
  staff: 1,
  choosing: 2,
  conflict: 2,
  paying: 3,
  done: 4,
};

const [serviceLabel, staffLabel, slotLabel, contactLabel] = BOOKING_LABELS;

type BookingStepsProps = {
  state: BookingState;
  pending: boolean;
  onReturn: (stage: Stage) => void;
};

export function BookingSteps({ state, pending, onReturn }: BookingStepsProps) {
  const { service, staffChoice, step, offer } = state;
  const held = step.kind === "paying" ? step.reservation : null;
  const chosen = staffChoice === "any" ? "Ktokolwiek" : firstNameOf(nameOf(offer.team, staffChoice));

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 md:px-6">
      <StepBar
        current={POSITION[step.kind]}
        disabled={pending}
        steps={[
          { label: serviceLabel, value: service.name, onReturn: () => onReturn("service") },
          {
            label: staffLabel,
            value: held ? held.staffName : chosen,
            onReturn: () => onReturn("staff"),
          },
          {
            label: slotLabel,
            value: held ? describeSlot(held.slot) : "",
            onReturn: () => onReturn("choosing"),
          },
          { label: contactLabel },
        ]}
      />
    </div>
  );
}
