import { describe, expect, it } from "vitest";
import { BRZYTWA, BRZYTWA_PLAN } from "@/data/brzytwa";
import { clock } from "@/lib/clock";
import { buildOffer, freeSlots, type Query, type StaffTime } from "../booking/availability";
import { initialBooking } from "../booking/booking-state";
import { NO_CONTACT } from "../booking/contact";
import { parseWanted } from "../booking/slot-request";
import { firstFull, outlook, parseWish, slotPath, type MyWait } from "./wait";

const TODAY = "2027-01-13";
const TOMORROW = "2027-01-14";
const offer = buildOffer(BRZYTWA, BRZYTWA_PLAN, clock());
const [service] = offer.services;
const EVENING: StaffTime = { staffId: "kuba", date: TOMORROW, start: 960, end: 1140 };

function kuba(...busy: StaffTime[]): Query {
  return { offer, busy, service, staffChoice: "kuba" };
}

describe("outlook", () => {
  it("lists only the free starts of that part of the day", () => {
    expect(outlook(kuba(), { date: TOMORROW, part: "evening" })).toMatchObject({
      kind: "free",
      starts: [960, 1005, 1050, 1095],
    });
  });

  it("finds an hour that its row shows under an earlier one", () => {
    const busy = [
      { ...EVENING, start: 600, end: 690 },
      { ...EVENING, start: 765, end: 1140 },
    ];

    expect(outlook(kuba(...busy), { date: TOMORROW, part: "morning" })).toMatchObject({
      starts: [690],
    });
    expect(outlook(kuba(...busy), { date: TOMORROW, part: "afternoon" })).toMatchObject({
      starts: [720],
    });
  });

  it("is full when visits take the whole part", () => {
    expect(outlook(kuba(EVENING), { date: TOMORROW, part: "evening" }).kind).toBe("full");
    expect(outlook(kuba(EVENING), { date: TOMORROW, part: "any" }).kind).toBe("free");
  });

  it("is closed, not full, when the hours have passed or nobody works", () => {
    expect(outlook(kuba(), { date: TODAY, part: "morning" }).kind).toBe("closed");
    expect(outlook(kuba(), { date: "2027-01-17", part: "any" }).kind).toBe("closed");
  });
});

describe("firstFull", () => {
  it("finds the part worth waiting for", () => {
    expect(firstFull(kuba(EVENING))).toEqual({ date: TOMORROW, part: "evening" });
    expect(firstFull(kuba())).toBeNull();
  });
});

describe("parseWish", () => {
  const wish = {
    salonId: BRZYTWA.id,
    serviceId: "cut",
    staffChoice: "any",
    date: TOMORROW,
    part: "evening",
  };

  it("accepts a day that can be booked", () => {
    expect(parseWish(wish, TODAY)).toEqual(wish);
  });

  it.each([
    null,
    { ...wish, date: "2027-01-12" },
    { ...wish, date: "2027-03-01" },
    { ...wish, part: "night" },
    { ...wish, serviceId: 5 },
  ])("refuses %j", (input) => {
    expect(parseWish(input, TODAY)).toBeNull();
  });
});

describe("the link to a freed slot", () => {
  const wait: MyWait = {
    id: "1",
    salon: BRZYTWA,
    serviceId: service.id,
    serviceName: service.name,
    staffId: "kuba",
    staffName: "Kuba Wrona",
    date: TOMORROW,
    part: "evening",
    free: [1005],
  };
  const params = Object.fromEntries(
    new URL(slotPath(wait, 1005), "http://localhost").searchParams,
  );
  const start = {
    service,
    serviceKnown: true,
    contact: NO_CONTACT,
    wanted: parseWanted(params),
  };

  it("opens the salon with that person and hour chosen", () => {
    const { staffChoice, step } = initialBooking({ ...start, availability: { offer, busy: [] } });

    expect(staffChoice).toBe("kuba");
    expect(step).toEqual({ kind: "choosing", slot: { date: TOMORROW, start: 1005 } });
  });

  it("chooses nothing when someone else was faster", () => {
    const { step } = initialBooking({ ...start, availability: { offer, busy: [EVENING] } });

    expect(step).toEqual({ kind: "choosing", slot: null });
  });

  it("ignores a broken hour", () => {
    expect(parseWanted({ ...params, godzina: "17" }).slot).toBeNull();
    expect(parseWanted({ ...params, dzien: "jutro" }).slot).toBeNull();
  });

  it("offers anyone when that person has left the salon", () => {
    const wanted = parseWanted({ osoba: "dawny-pracownik" });
    const availability = { offer, busy: [] };

    expect(initialBooking({ ...start, wanted, availability }).staffChoice).toBe("any");
  });

  it("opens the nearest free hour of a person when no hour is given", () => {
    const wanted = parseWanted({ osoba: "marta" });
    const query = { offer, busy: [], service, staffChoice: "marta" };
    const { staffChoice, step } = initialBooking({
      ...start,
      wanted,
      availability: { offer, busy: [] },
    });

    expect(staffChoice).toBe("marta");
    expect(step).toEqual({ kind: "choosing", slot: freeSlots(query)[0] });
  });
});
