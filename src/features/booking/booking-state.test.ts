import { describe, expect, it } from "vitest";
import { findFreeStaff, nearestFreeSlots, slotStarts, type Slot } from "./availability";
import {
  bookingReducer,
  initialBooking,
  type BookingAction,
  type BookingState,
} from "./booking-state";

const THURSDAY_1430: Slot = { date: "2027-01-14", start: 870 };

function run(state: BookingState, ...actions: BookingAction[]): BookingState {
  return actions.reduce(bookingReducer, state);
}

describe("booking", () => {
  it("offers twelve starts for a 45 minute service and seven for a 75 minute one", () => {
    expect(slotStarts("cut")).toHaveLength(12);
    expect(slotStarts("cutAndBeard")).toEqual([600, 675, 750, 825, 900, 975, 1050]);
  });

  it("never offers a start that already passed today", () => {
    const query = { serviceId: "cut", staffChoice: "any", taken: [] } as const;

    expect(findFreeStaff({ date: "2027-01-13", start: 690 }, query)).toBeNull();
  });

  it("holds the chosen slot while the client pays", () => {
    const state = run(initialBooking(false), { type: "reserve", slot: THURSDAY_1430 });

    expect(state.step).toEqual({
      kind: "paying",
      reservation: { serviceId: "cut", staffId: "kuba", slot: THURSDAY_1430 },
    });
  });

  it("does not let the same slot be booked twice", () => {
    const state = run(
      initialBooking(false),
      { type: "reserve", slot: THURSDAY_1430 },
      { type: "pay" },
      { type: "bookAnother" },
      { type: "reserve", slot: THURSDAY_1430 },
    );

    expect(state.step).toEqual({ kind: "conflict", lost: THURSDAY_1430 });
  });

  it("blocks a longer service that would run into a booked visit", () => {
    const booked = run(
      initialBooking(false),
      { type: "reserve", slot: THURSDAY_1430 },
      { type: "pay" },
    );
    const query = { ...booked, serviceId: "cutAndBeard" } as const;

    expect(findFreeStaff({ date: "2027-01-14", start: 825 }, query)).toBeNull();
  });

  it("shows the three nearest free slots after losing the race, then lets one be booked", () => {
    const lost = run(initialBooking(true), { type: "reserve", slot: THURSDAY_1430 });

    expect(lost.step).toEqual({ kind: "conflict", lost: THURSDAY_1430 });
    expect(nearestFreeSlots(THURSDAY_1430, lost, 3)).toEqual([
      { date: "2027-01-14", start: 915 },
      { date: "2027-01-14", start: 960 },
      { date: "2027-01-14", start: 645 },
    ]);

    const retried = run(lost, { type: "reserve", slot: { date: "2027-01-14", start: 915 } });

    expect(retried.step.kind).toBe("paying");
  });

  it("releases the slot when the hold runs out", () => {
    const state = run(
      initialBooking(false),
      { type: "reserve", slot: THURSDAY_1430 },
      { type: "holdExpired" },
    );

    expect(state.step).toEqual({ kind: "choosing", slot: null });
    expect(findFreeStaff(THURSDAY_1430, state)).toBe("kuba");
  });
});
