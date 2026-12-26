import { addDays } from "@/lib/dates";
import type { Service } from "../salon/plan";
import {
  findFreeStaff,
  freeSlots,
  slotStarts,
  toBusyTime,
  type Availability,
  type Reservation,
  type Slot,
  type StaffChoice,
  type Wanted,
} from "./availability";
import type { Contact } from "./contact";

export type Step =
  | { kind: "choosing"; slot: Slot | null }
  | { kind: "conflict"; lost: Slot }
  | { kind: "paying"; visitId: string; reservation: Reservation }
  | { kind: "done"; reservation: Reservation };

export type BookingState = Availability & {
  service: Service;
  staffChoice: StaffChoice;
  contact: Contact;
  step: Step;
};

export type BookingAction =
  | { type: "chooseService"; service: Service }
  | { type: "chooseStaff"; staffChoice: StaffChoice }
  | { type: "chooseSlot"; slot: Slot }
  | { type: "showAllSlots" }
  | { type: "slotHeld"; visitId: string; reservation: Reservation }
  | { type: "slotLost"; slot: Slot; availability: Availability }
  | { type: "slotReleased"; slot: Slot | null; availability: Availability }
  | { type: "synced"; availability: Availability }
  | { type: "editContact"; contact: Contact }
  | { type: "paid" }
  | { type: "bookAnother" };

const SUGGESTED_START = 870;

function wantedStaff({ offer }: Availability, service: Service, wanted?: Wanted): StaffChoice {
  const stillWorks = offer.team.some(({ id }) => id === wanted?.staffChoice);

  return wanted && stillWorks ? staffOrAnyone(service, wanted.staffChoice) : "any";
}

function staffOrAnyone({ staff }: Service, choice: StaffChoice): StaffChoice {
  return choice === "any" || staff.includes(choice) ? choice : "any";
}

export type BookingStart = {
  availability: Availability;
  service: Service;
  showNearest: boolean;
  wanted?: Wanted;
  contact: Contact;
};

export function initialBooking(start: BookingStart): BookingState {
  const { availability, service, showNearest, wanted, contact } = start;

  if (wanted?.slot) {
    const staffChoice = wantedStaff(availability, service, wanted);
    const choice = { ...availability, service, staffChoice, contact };

    return withChoice({ ...choice, step: { kind: "choosing", slot: null } }, {}, wanted.slot);
  }

  if (showNearest) {
    const staffChoice = wantedStaff(availability, service, wanted);
    const choice = { ...availability, service, staffChoice };
    const [slot = null] = freeSlots(choice);

    return { ...choice, contact, step: { kind: "choosing", slot } };
  }

  const staffChoice = staffOrAnyone(service, "kuba");
  const choice = { ...availability, service, staffChoice };
  const suggested = { date: addDays(choice.offer.now.date, 1), start: SUGGESTED_START };
  const isOffered = slotStarts(choice.offer, service).includes(suggested.start);
  const isFree = isOffered && findFreeStaff(suggested, choice) !== null;

  return {
    ...choice,
    contact,
    step: { kind: "choosing", slot: isFree ? suggested : null },
  };
}

function withAvailability(state: BookingState, availability: Availability): BookingState {
  const { services } = availability.offer;
  const same = services.find(({ id }) => id === state.service.id);
  const service = same ?? services[0] ?? state.service;

  return {
    ...state,
    ...availability,
    service,
    staffChoice: staffOrAnyone(service, state.staffChoice),
  };
}

type Choice = Partial<Pick<BookingState, "service" | "staffChoice">>;

function chosenSlot({ step }: BookingState): Slot | null {
  return step.kind === "choosing" ? step.slot : null;
}

function withChoice(state: BookingState, choice: Choice, slot = chosenSlot(state)): BookingState {
  const next = { ...state, ...choice };

  const stillFits =
    slot !== null &&
    slotStarts(next.offer, next.service).includes(slot.start) &&
    findFreeStaff(slot, next) !== null;

  return { ...next, step: { kind: "choosing", slot: stillFits ? slot : null } };
}

export function bookingReducer(state: BookingState, action: BookingAction): BookingState {
  switch (action.type) {
    case "chooseService": {
      const { service } = action;

      return withChoice(state, { service, staffChoice: staffOrAnyone(service, state.staffChoice) });
    }

    case "chooseStaff":
      return withChoice(state, { staffChoice: action.staffChoice });

    case "chooseSlot":
      return { ...state, step: { kind: "choosing", slot: action.slot } };

    case "slotHeld": {
      const { visitId, reservation } = action;

      return { ...state, step: { kind: "paying", visitId, reservation } };
    }

    case "slotLost":
      return {
        ...withAvailability(state, action.availability),
        step: { kind: "conflict", lost: action.slot },
      };

    case "slotReleased":
      return withChoice(withAvailability(state, action.availability), {}, action.slot);

    case "synced": {
      const synced = withAvailability(state, action.availability);

      return state.step.kind === "choosing" ? withChoice(synced, {}) : synced;
    }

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
