import type { ServiceId } from "@/data/salon";
import {
  findFreeStaff,
  slotStarts,
  toBusyTime,
  type BusyTime,
  type Reservation,
  type Slot,
  type StaffChoice,
} from "./availability";
import type { Contact } from "./contact";

export type Step =
  | { kind: "choosing"; slot: Slot | null }
  | { kind: "conflict"; lost: Slot }
  | { kind: "paying"; visitId: string; reservation: Reservation }
  | { kind: "done"; reservation: Reservation };

export type BookingState = {
  serviceId: ServiceId;
  staffChoice: StaffChoice;
  contact: Contact;
  busy: readonly BusyTime[];
  step: Step;
};

export type BookingAction =
  | { type: "chooseService"; serviceId: ServiceId }
  | { type: "chooseStaff"; staffChoice: StaffChoice }
  | { type: "chooseSlot"; slot: Slot }
  | { type: "showAllSlots" }
  | { type: "slotHeld"; visitId: string; reservation: Reservation }
  | { type: "slotLost"; slot: Slot; busy: readonly BusyTime[] }
  | { type: "slotReleased"; slot: Slot | null; busy: readonly BusyTime[] }
  | { type: "editContact"; contact: Contact }
  | { type: "paid" }
  | { type: "bookAnother" };

const SUGGESTED_SLOT: Slot = { date: "2027-01-14", start: 870 };

export function initialBooking(busy: readonly BusyTime[]): BookingState {
  const choice = { serviceId: "cut", staffChoice: "kuba", busy } as const;
  const isFree = findFreeStaff(SUGGESTED_SLOT, choice) !== null;

  return {
    ...choice,
    contact: { name: "Adam Nowak", email: "adam@example.com" },
    step: { kind: "choosing", slot: isFree ? SUGGESTED_SLOT : null },
  };
}

type Choice = Partial<Pick<BookingState, "serviceId" | "staffChoice">>;

function withChoice(state: BookingState, choice: Choice): BookingState {
  const next = { ...state, ...choice };
  const slot = state.step.kind === "choosing" ? state.step.slot : null;

  const stillFits =
    slot !== null &&
    slotStarts(next.serviceId).includes(slot.start) &&
    findFreeStaff(slot, next) !== null;

  return { ...next, step: { kind: "choosing", slot: stillFits ? slot : null } };
}

export function bookingReducer(state: BookingState, action: BookingAction): BookingState {
  switch (action.type) {
    case "chooseService":
      return withChoice(state, { serviceId: action.serviceId });

    case "chooseStaff":
      return withChoice(state, { staffChoice: action.staffChoice });

    case "chooseSlot":
      return { ...state, step: { kind: "choosing", slot: action.slot } };

    case "slotHeld": {
      const { visitId, reservation } = action;

      return { ...state, step: { kind: "paying", visitId, reservation } };
    }

    case "slotLost":
      return { ...state, busy: action.busy, step: { kind: "conflict", lost: action.slot } };

    case "slotReleased":
      return { ...state, busy: action.busy, step: { kind: "choosing", slot: action.slot } };

    case "editContact":
      return { ...state, contact: action.contact };

    case "paid": {
      if (state.step.kind !== "paying") return state;

      const { reservation } = state.step;

      return {
        ...state,
        busy: [...state.busy, toBusyTime(reservation)],
        step: { kind: "done", reservation },
      };
    }

    case "showAllSlots":
    case "bookAnother":
      return { ...state, step: { kind: "choosing", slot: null } };

    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}
