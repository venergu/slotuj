import type { Service } from "../salon/plan";
import {
  findBookableStaff,
  freeSlots,
  toBusyTime,
  whoPerforms,
  type Availability,
  type Reservation,
  type Slot,
  type StaffChoice,
  type Wanted,
} from "./availability";
import type { Contact } from "./contact";
import type { Stage } from "./stage";

export type Step =
  | { kind: "service"; slot: Slot | null }
  | { kind: "staff"; slot: Slot | null }
  | { kind: "choosing"; slot: Slot | null }
  | { kind: "conflict"; lost: Slot }
  | { kind: "paying"; visitId: string; reservation: Reservation }
  | { kind: "done"; reservation: Reservation };

export type BookingState = Availability & {
  service: Service;
  staffChoice: StaffChoice;
  contact: Contact;
  serviceChosen: boolean;
  staffChosen: boolean;
  step: Step;
};

export type BookingAction =
  | { type: "chooseService"; service: Service }
  | { type: "chooseStaff"; staffChoice: StaffChoice }
  | { type: "chooseSlot"; slot: Slot }
  | { type: "returnTo"; stage: Stage }
  | { type: "showAllSlots" }
  | { type: "slotHeld"; visitId: string; reservation: Reservation }
  | { type: "slotLost"; slot: Slot; availability: Availability }
  | { type: "slotReleased"; slot: Slot | null; availability: Availability; stage: Stage }
  | { type: "synced"; availability: Availability }
  | { type: "editContact"; contact: Contact }
  | { type: "paid" }
  | { type: "bookAnother" };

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
  serviceKnown: boolean;
  wanted?: Wanted;
  contact: Contact;
};

function stageAfterService(availability: Availability, service: Service): Stage {
  return whoPerforms({ ...availability, service }).length > 1 ? "staff" : "choosing";
}

export function initialBooking(start: BookingStart): BookingState {
  const { availability, service, serviceKnown, wanted, contact } = start;
  const staffChoice = wantedStaff(availability, service, wanted);
  const staffChosen = staffChoice !== "any";
  const booking = { ...availability, service, staffChoice, contact };

  if (wanted?.slot) {
    const step = { kind: "choosing", slot: null } as const;

    return withChoice(
      { ...booking, serviceChosen: true, staffChosen: true, step },
      {},
      { slot: wanted.slot },
    );
  }

  if (!serviceKnown) {
    return {
      ...booking,
      serviceChosen: false,
      staffChosen: false,
      step: { kind: "service", slot: null },
    };
  }

  const kind = staffChosen ? "choosing" : stageAfterService(availability, service);
  const [nearest = null] = staffChosen ? freeSlots(booking) : [];

  return { ...booking, serviceChosen: true, staffChosen, step: { kind, slot: nearest } };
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

type Choice = Partial<
  Pick<BookingState, "service" | "staffChoice" | "serviceChosen" | "staffChosen">
>;

function chosenSlot({ step }: BookingState): Slot | null {
  return "slot" in step ? step.slot : null;
}

type Place = { stage?: Stage; slot?: Slot | null };

function withChoice(state: BookingState, choice: Choice, place: Place = {}): BookingState {
  const { stage = "choosing", slot = chosenSlot(state) } = place;
  const next = { ...state, ...choice };
  const stillFits = slot !== null && findBookableStaff(slot, next) !== null;

  return { ...next, step: { kind: stage, slot: stillFits ? slot : null } };
}

export function bookingReducer(state: BookingState, action: BookingAction): BookingState {
  switch (action.type) {
    case "chooseService": {
      const { service } = action;

      const staffChoice = staffOrAnyone(service, state.staffChoice);

      return withChoice(
        state,
        { service, staffChoice, serviceChosen: true },
        { stage: stageAfterService(state, service) },
      );
    }

    case "chooseStaff":
      return withChoice(state, { staffChoice: action.staffChoice, staffChosen: true });

    case "chooseSlot":
      return { ...state, step: { kind: "choosing", slot: action.slot } };

    case "returnTo":
      return withChoice(state, {}, { stage: action.stage });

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
      return withChoice(withAvailability(state, action.availability), {}, action);

    case "synced": {
      const synced = withAvailability(state, action.availability);

      return "slot" in state.step ? withChoice(synced, {}, { stage: state.step.kind }) : synced;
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
      return { ...state, step: { kind: "choosing", slot: null } };

    case "bookAnother":
      return {
        ...state,
        staffChoice: "any",
        serviceChosen: false,
        staffChosen: false,
        step: { kind: "service", slot: null },
      };

    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}
