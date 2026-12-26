import { describe, expect, it } from "vitest";
import { BRZYTWA } from "@/data/brzytwa";
import { DEMO_PLAN, DEMO_SERVICES } from "@/data/demo-plan";
import {
  buildOffer,
  dayWindows,
  findBookableStaff,
  findFreeStaff,
  nearestFreeSlots,
  windowRows,
  toBusyTime,
  toReservation,
  type Reservation,
  type Slot,
  type StaffTime,
} from "./availability";
import {
  bookingReducer,
  initialBooking,
  type BookingAction,
  type BookingState,
} from "./booking-state";
import { SAMPLE_CONTACT } from "./contact";
import type { SalonPlan } from "../salon/plan";
import { parseSlotRequest } from "./slot-request";

const NOW = { date: "2027-01-13", minute: 740 } as const;
const THURSDAY_1430: Slot = { date: "2027-01-14", start: 870 };
const [CUT, CUT_AND_BEARD] = DEMO_SERVICES;
const OFFER = buildOffer(BRZYTWA, DEMO_PLAN, NOW);
const RESERVATION: Reservation = toReservation(OFFER, {
  service: CUT,
  staffId: "kuba",
  slot: THURSDAY_1430,
});
const KUBA_BUSY: StaffTime = toBusyTime(RESERVATION);

function start(busy: readonly StaffTime[] = []): BookingState {
  const availability = { offer: OFFER, busy };

  return initialBooking({ availability, service: CUT, showNearest: false, contact: SAMPLE_CONTACT });
}

function run(state: BookingState, ...actions: BookingAction[]): BookingState {
  return actions.reduce(bookingReducer, state);
}

describe("free slots", () => {
  it("offers twelve starts for a 45 minute service and seven for a 75 minute one", () => {
    expect(windowRows(OFFER, CUT)).toHaveLength(12);
    expect(windowRows(OFFER, CUT_AND_BEARD)).toEqual([600, 675, 750, 825, 900, 975, 1050]);
  });

  it("never offers a start that already passed today", () => {
    const query = { offer: OFFER, service: CUT, staffChoice: "any", busy: [] } as const;

    expect(findFreeStaff({ date: "2027-01-13", start: 690 }, query)).toBeNull();
  });

  it("respects days off, shift ends and breaks", () => {
    const kuba = { offer: OFFER, service: CUT, staffChoice: "kuba", busy: [] } as const;

    expect(findFreeStaff({ date: "2027-01-19", start: 600 }, kuba)).toBeNull();
    expect(findFreeStaff({ date: "2027-01-18", start: 1050 }, kuba)).toBeNull();
    expect(findFreeStaff({ date: "2027-01-14", start: 780 }, kuba)).toBeNull();
    expect(findFreeStaff({ date: "2027-01-14", start: 735 }, kuba)).toBe("kuba");
  });

  it("gives the client someone else when the first person is busy", () => {
    const query = { offer: OFFER, service: CUT, staffChoice: "any", busy: [KUBA_BUSY] } as const;

    expect(findFreeStaff(THURSDAY_1430, query)).toBe("igor");
  });

  it("blocks a longer service that would run into a booked visit", () => {
    const query = {
      offer: OFFER,
      service: CUT_AND_BEARD,
      staffChoice: "kuba",
      busy: [KUBA_BUSY],
    } as const;

    expect(findFreeStaff({ date: "2027-01-14", start: 825 }, query)).toBeNull();
  });
});

describe("windows of a day", () => {
  const DAY = "2027-01-14";
  const query = { offer: OFFER, service: CUT, staffChoice: "kuba", busy: [] } as const;
  const visit = (start: number, end: number): StaffTime => ({
    staffId: "kuba",
    date: DAY,
    start,
    end,
  });
  const startsWith = (busy: StaffTime[], chosen: Slot | null = null) =>
    dayWindows(DAY, { ...query, busy }, chosen).flatMap(({ slot }) => slot?.start ?? []);

  it("light up for a gap that begins between two rows", () => {
    expect(startsWith([visit(600, 855), visit(900, 1140)])).toEqual([855]);
  });

  it("stay dark when the gap is too short", () => {
    expect(startsWith([visit(600, 870), visit(900, 1140)])).toEqual([]);
  });

  it("keep one window for each row, so the facade never changes its shape", () => {
    expect(dayWindows(DAY, query)).toHaveLength(12);
    expect(dayWindows(DAY, { ...query, busy: [visit(600, 1140)] })).toHaveLength(12);
  });

  it("keep showing the chosen hour after an earlier one in its row is freed", () => {
    const chosen: Slot = { date: DAY, start: 615 };

    expect(startsWith([], chosen)[0]).toBe(615);
    expect(startsWith([])[0]).toBe(600);
  });

  it("take only full quarters and rows of the grid", () => {
    expect(findBookableStaff({ date: DAY, start: 615 }, query)).toBe("kuba");
    expect(findBookableStaff({ date: DAY, start: 607 }, query)).toBeNull();
  });
});

describe("booking", () => {
  it("starts with the suggested slot only when it is free", () => {
    expect(start().step).toEqual({ kind: "choosing", slot: THURSDAY_1430 });
    expect(start([KUBA_BUSY]).step).toEqual({ kind: "choosing", slot: null });
  });

  it("opens on the nearest slot of the service chosen in the catalogue", () => {
    const { service, staffChoice, step } = initialBooking({
      availability: { offer: OFFER, busy: [] },
      service: CUT_AND_BEARD,
      showNearest: true,
      contact: SAMPLE_CONTACT,
    });

    expect({ service, staffChoice }).toEqual({ service: CUT_AND_BEARD, staffChoice: "any" });
    expect(step).toEqual({ kind: "choosing", slot: { date: "2027-01-13", start: 750 } });
  });

  it("marks the slot as busy once the deposit is paid", () => {
    const state = run(
      start(),
      { type: "slotHeld", visitId: "visit", reservation: RESERVATION },
      { type: "paid" },
    );

    expect(state.step).toEqual({ kind: "done", reservation: RESERVATION });
    expect(findFreeStaff(THURSDAY_1430, state)).toBeNull();
  });

  it("shows the three nearest free slots after losing the race", () => {
    const state = run(start(), {
      type: "slotLost",
      slot: THURSDAY_1430,
      availability: { offer: OFFER, busy: [KUBA_BUSY] },
    });

    expect(state.step).toEqual({ kind: "conflict", lost: THURSDAY_1430 });
    expect(nearestFreeSlots(THURSDAY_1430, state, 3)).toEqual([
      { date: "2027-01-14", start: 825 },
      { date: "2027-01-14", start: 915 },
      { date: "2027-01-14", start: 810 },
    ]);
  });
});

describe("offer", () => {
  it("keeps a pause after the visit free, but lets it run past the end of the shift", () => {
    const service = { ...CUT, pauseAfter: 15 };
    const query = { offer: OFFER, service, staffChoice: "kuba", busy: [KUBA_BUSY] } as const;

    expect(findFreeStaff({ date: "2027-01-14", start: 825 }, query)).toBeNull();
    expect(findFreeStaff({ date: "2027-01-14", start: 810 }, query)).toBe("kuba");
    expect(findFreeStaff({ date: "2027-01-14", start: 1095 }, query)).toBe("kuba");
  });

  it("follows shifts, opening hours and leave", () => {
    const date = "2027-01-14";
    const plan: SalonPlan = {
      ...DEMO_PLAN,
      opening: { ...DEMO_PLAN.opening, weekdays: { start: 540, end: 1080 } },
      shiftChanges: [{ staffId: "marta", date, shift: { start: 540, end: 1140 } }],
      daysOff: [{ staffId: "igor", from: date, to: date }],
    };
    const { working, frame } = buildOffer(BRZYTWA, plan, NOW);

    expect(frame).toEqual({ start: 540, end: 1080 });
    expect(working.filter((time) => time.date === date)).toEqual([
      { staffId: "kuba", date, start: 600, end: 1080 },
      { staffId: "marta", date, start: 540, end: 1080 },
    ]);
  });

  it("switches to anyone when the chosen person does not perform the service", () => {
    const service = { ...CUT_AND_BEARD, staff: ["marta"] } as const;

    expect(run(start(), { type: "chooseService", service }).staffChoice).toBe("any");
  });

  it("picks up new prices when the page loads again", () => {
    const services = [{ ...CUT, price: 100 }, CUT_AND_BEARD];
    const availability = { offer: { ...OFFER, services }, busy: [] };
    const state = run(start(), { type: "synced", availability });

    expect(state.service.price).toBe(100);
    expect(state.step).toEqual({ kind: "choosing", slot: THURSDAY_1430 });
  });
});

describe("parseSlotRequest", () => {
  const valid = { salonId: BRZYTWA.id, serviceId: "cut", staffChoice: "any", slot: THURSDAY_1430 };

  it("accepts a slot from the grid", () => {
    expect(parseSlotRequest(valid)).toEqual(valid);
  });

  it.each([
    null,
    "cut",
    { ...valid, serviceId: 7 },
    { ...valid, salonId: undefined },
    { ...valid, staffChoice: ["kuba"] },
    { ...valid, slot: { ...THURSDAY_1430, date: "2030-01-01" } },
    { ...valid, slot: { ...THURSDAY_1430, start: 870.5 } },
  ])("rejects %j", (input) => {
    expect(parseSlotRequest(input)).toBeNull();
  });
});
