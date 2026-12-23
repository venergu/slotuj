import { describe, expect, it } from "vitest";
import {
  findFreeStaff,
  nearestFreeSlots,
  slotStarts,
  toBusyTime,
  type BusyTime,
  type Reservation,
  type Slot,
} from "./availability";
import {
  bookingReducer,
  initialBooking,
  type BookingAction,
  type BookingState,
} from "./booking-state";
import { parseSlotRequest } from "./slot-request";

const THURSDAY_1430: Slot = { date: "2027-01-14", start: 870 };
const RESERVATION: Reservation = { serviceId: "cut", staffId: "kuba", slot: THURSDAY_1430 };
const KUBA_BUSY: BusyTime = toBusyTime(RESERVATION);

function run(state: BookingState, ...actions: BookingAction[]): BookingState {
  return actions.reduce(bookingReducer, state);
}

describe("free slots", () => {
  it("offers twelve starts for a 45 minute service and seven for a 75 minute one", () => {
    expect(slotStarts("cut")).toHaveLength(12);
    expect(slotStarts("cutAndBeard")).toEqual([600, 675, 750, 825, 900, 975, 1050]);
  });

  it("never offers a start that already passed today", () => {
    const query = { serviceId: "cut", staffChoice: "any", busy: [] } as const;

    expect(findFreeStaff({ date: "2027-01-13", start: 690 }, query)).toBeNull();
  });

  it("respects days off, shift ends and breaks", () => {
    const kuba = { serviceId: "cut", staffChoice: "kuba", busy: [] } as const;

    expect(findFreeStaff({ date: "2027-01-19", start: 600 }, kuba)).toBeNull();
    expect(findFreeStaff({ date: "2027-01-18", start: 1050 }, kuba)).toBeNull();
    expect(findFreeStaff({ date: "2027-01-14", start: 780 }, kuba)).toBeNull();
    expect(findFreeStaff({ date: "2027-01-14", start: 735 }, kuba)).toBe("kuba");
  });

  it("gives the client someone else when the first person is busy", () => {
    const query = { serviceId: "cut", staffChoice: "any", busy: [KUBA_BUSY] } as const;

    expect(findFreeStaff(THURSDAY_1430, query)).toBe("igor");
  });

  it("blocks a longer service that would run into a booked visit", () => {
    const query = { serviceId: "cutAndBeard", staffChoice: "kuba", busy: [KUBA_BUSY] } as const;

    expect(findFreeStaff({ date: "2027-01-14", start: 825 }, query)).toBeNull();
  });
});

describe("booking", () => {
  it("starts with the suggested slot only when it is free", () => {
    expect(initialBooking([]).step).toEqual({ kind: "choosing", slot: THURSDAY_1430 });
    expect(initialBooking([KUBA_BUSY]).step).toEqual({ kind: "choosing", slot: null });
  });

  it("marks the slot as busy once the deposit is paid", () => {
    const state = run(
      initialBooking([]),
      { type: "slotHeld", visitId: "visit", reservation: RESERVATION },
      { type: "paid" },
    );

    expect(state.step).toEqual({ kind: "done", reservation: RESERVATION });
    expect(findFreeStaff(THURSDAY_1430, state)).toBeNull();
  });

  it("shows the three nearest free slots after losing the race", () => {
    const state = run(initialBooking([]), {
      type: "slotLost",
      slot: THURSDAY_1430,
      busy: [KUBA_BUSY],
    });

    expect(state.step).toEqual({ kind: "conflict", lost: THURSDAY_1430 });
    expect(nearestFreeSlots(THURSDAY_1430, state, 3)).toEqual([
      { date: "2027-01-14", start: 825 },
      { date: "2027-01-14", start: 915 },
      { date: "2027-01-14", start: 960 },
    ]);
  });
});

describe("parseSlotRequest", () => {
  const valid = { serviceId: "cut", staffChoice: "any", slot: THURSDAY_1430 };

  it("accepts a slot from the grid", () => {
    expect(parseSlotRequest(valid)).toEqual(valid);
  });

  it.each([
    null,
    "cut",
    { ...valid, serviceId: "toString" },
    { ...valid, staffChoice: "olga" },
    { ...valid, slot: { ...THURSDAY_1430, date: "2030-01-01" } },
    { ...valid, slot: { ...THURSDAY_1430, start: 871 } },
  ])("rejects %j", (input) => {
    expect(parseSlotRequest(input)).toBeNull();
  });
});
