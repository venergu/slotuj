import type { ServiceId } from "@/data/salon";
import {
  findFreeStaff,
  slotStarts,
  type Reservation,
  type Slot,
  type StaffChoice,
} from "./availability";

export type Contact = { name: string; email: string };

export type Step =
  | { kind: "choosing"; slot: Slot | null }
  | { kind: "conflict"; lost: Slot }
  | { kind: "paying"; reservation: Reservation }
  | { kind: "done"; reservation: Reservation };

export type BookingState = {
  serviceId: ServiceId;
  staffChoice: StaffChoice;
  contact: Contact;
  taken: readonly Reservation[];
  rivalWaiting: boolean;
  step: Step;
};

export type BookingAction =
  | { type: "chooseService"; serviceId: ServiceId }
  | { type: "chooseStaff"; staffChoice: StaffChoice }
  | { type: "chooseSlot"; slot: Slot }
  | { type: "showAllSlots" }
  | { type: "reserve"; slot: Slot }
  | { type: "changeSlot" }
  | { type: "holdExpired" }
  | { type: "editContact"; contact: Contact }
  | { type: "pay" }
  | { type: "bookAnother" };

export function initialBooking(rivalWaiting: boolean): BookingState {
  return {
    serviceId: "cut",
    staffChoice: "kuba",
    contact: { name: "Adam Nowak", email: "adam@example.com" },
    taken: [],
    rivalWaiting,
    step: { kind: "choosing", slot: { date: "2027-01-14", start: 870 } },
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

function reserve(state: BookingState, slot: Slot): BookingState {
  const staffId = findFreeStaff(slot, state);

  if (!staffId) return { ...state, step: { kind: "conflict", lost: slot } };

  const reservation: Reservation = { serviceId: state.serviceId, staffId, slot };

  if (state.rivalWaiting) {
    return {
      ...state,
      rivalWaiting: false,
      taken: [...state.taken, reservation],
      step: { kind: "conflict", lost: slot },
    };
  }

  return { ...state, step: { kind: "paying", reservation } };
}

export function bookingReducer(state: BookingState, action: BookingAction): BookingState {
  switch (action.type) {
    case "chooseService":
      return withChoice(state, { serviceId: action.serviceId });

    case "chooseStaff":
      return withChoice(state, { staffChoice: action.staffChoice });

    case "chooseSlot":
      return { ...state, step: { kind: "choosing", slot: action.slot } };

    case "showAllSlots":
    case "holdExpired":
      return { ...state, step: { kind: "choosing", slot: null } };

    case "reserve":
      return reserve(state, action.slot);

    case "changeSlot":
      if (state.step.kind !== "paying") return state;

      return { ...state, step: { kind: "choosing", slot: state.step.reservation.slot } };

    case "editContact":
      return { ...state, contact: action.contact };

    case "pay":
      if (state.step.kind !== "paying") return state;

      return {
        ...state,
        taken: [...state.taken, state.step.reservation],
        step: { kind: "done", reservation: state.step.reservation },
      };

    case "bookAnother":
      return { ...state, step: { kind: "choosing", slot: null } };

    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}
