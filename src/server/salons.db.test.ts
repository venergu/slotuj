import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DEMO_PLAN } from "@/data/demo-plan";
import type { Visit } from "@/features/calendar/visit";
import { changeVisits } from "./calendar";
import { loadCatalogue } from "./catalogue";
import { db } from "./db";
import { archiveService, loadPlan, setServiceOnline, updateService } from "./salon";
import { changeOpening, changeShifts, decideLeave, loadLeaves, loadSchedule, requestLeave } from "./schedule";
import { addNeighbour, NEIGHBOUR_ID, NEIGHBOUR_PLAN, resetSalon, SALON_ID } from "./test-salon";
import { findAvailability, holdSlot, loadBusyTimes, loadVisits } from "./visits";

const [OLA] = NEIGHBOUR_PLAN.team;
const [HAIRCUT] = NEIGHBOUR_PLAN.services;
const DAY = "2027-01-14";
const EWA: Visit = {
  id: "3f0c7a52-3d1b-4c55-9a51-0d6f0f6f2b11",
  date: DAY,
  staffId: OLA.id,
  start: 870,
  end: 930,
  pauseAfter: 0,
  serviceId: HAIRCUT.id,
  serviceName: HAIRCUT.name,
  price: HAIRCUT.price,
  deposit: HAIRCUT.deposit,
  client: "Ewa Lis",
  email: null,
  depositPaid: false,
  paidByCard: false,
  finished: false,
};

beforeEach(async () => {
  await resetSalon();
  await addNeighbour();
});

afterAll(async () => {
  await db.$disconnect();
});

describe("one salon and its neighbour", () => {
  it("keep separate teams, services and visits", async () => {
    await changeVisits(NEIGHBOUR_ID, EWA.date, { kind: "add", visit: EWA });

    expect(await loadPlan(SALON_ID)).toEqual(DEMO_PLAN);
    expect(await loadPlan(NEIGHBOUR_ID)).toEqual(NEIGHBOUR_PLAN);
    expect(await loadVisits({ salonId: SALON_ID })).toEqual([]);
    expect(await loadVisits({ salonId: NEIGHBOUR_ID })).toEqual([EWA]);
    expect(await loadBusyTimes(SALON_ID)).toEqual([]);
  });

  it("cannot touch each other's visits", async () => {
    await changeVisits(NEIGHBOUR_ID, EWA.date, { kind: "add", visit: EWA });

    const cancelled = await changeVisits(SALON_ID, EWA.date, { kind: "cancel", id: EWA.id });
    const taken = await changeVisits(SALON_ID, EWA.date, {
      kind: "move",
      id: EWA.id,
      staffId: "kuba",
      start: 870,
    });
    const given = await changeVisits(NEIGHBOUR_ID, EWA.date, {
      kind: "move",
      id: EWA.id,
      staffId: "kuba",
      start: 870,
    });

    expect(cancelled.problem).toBe("Tej wizyty już nie ma w kalendarzu.");
    expect(cancelled.visits).toEqual([]);
    expect(taken.problem).toBe("Tej wizyty już nie ma w kalendarzu.");
    expect(given.problem).toBe("Tej osoby nie ma w zespole");
    expect(await loadVisits({ salonId: NEIGHBOUR_ID })).toEqual([EWA]);
  });

  it("cannot add visits to someone else's team or price list", async () => {
    const toOla = await changeVisits(SALON_ID, EWA.date, { kind: "add", visit: EWA });
    const foreignService = { ...EWA, staffId: "kuba" };
    const withService = await changeVisits(SALON_ID, EWA.date, { kind: "add", visit: foreignService });

    expect(toOla.problem).toBe("Tej osoby nie ma w zespole");
    expect(withService.problem).toBe("Tej usługi już nie ma w cenniku.");
    expect(await db.visit.count()).toBe(0);
  });

  it("cannot change each other's services", async () => {
    const values = { ...HAIRCUT, price: 1 };

    expect(await updateService(SALON_ID, HAIRCUT.id, values)).toBe(false);
    await setServiceOnline(SALON_ID, HAIRCUT.id, false);
    await archiveService(SALON_ID, HAIRCUT.id);

    expect(await loadPlan(NEIGHBOUR_ID)).toEqual(NEIGHBOUR_PLAN);
  });

  it("cannot change each other's shifts, hours or leave", async () => {
    const dayOff = { staffId: OLA.id, date: DAY, shift: null } as const;

    expect(await changeShifts(SALON_ID, [dayOff])).toBe("Tej osoby nie ma w zespole.");
    await changeOpening(SALON_ID, { weekdays: null, saturday: null, sunday: null });
    expect(await loadPlan(NEIGHBOUR_ID)).toEqual(NEIGHBOUR_PLAN);

    await requestLeave(OLA.id, { from: DAY, to: DAY });

    const [{ id }] = await loadLeaves(OLA.id);

    expect((await loadSchedule(SALON_ID)).leaves).toEqual([]);
    expect(await decideLeave(SALON_ID, id, "approved")).toBe("Tej prośby już nie ma.");
    expect(await decideLeave(NEIGHBOUR_ID, id, "approved")).toBeNull();
  });
});

describe("booking in a chosen salon", () => {
  const slot = { date: DAY, start: 840 } as const;

  it("holds a slot with someone from that salon", async () => {
    const request = { salonId: NEIGHBOUR_ID, serviceId: HAIRCUT.id, staffChoice: "any", slot };
    const result = await holdSlot(request);

    expect(result).toMatchObject({
      kind: "held",
      reservation: { salon: { id: NEIGHBOUR_ID }, staffId: OLA.id, staffName: OLA.name },
    });
  });

  it.each([
    { salonId: SALON_ID, serviceId: HAIRCUT.id, staffChoice: "any", slot },
    { salonId: NEIGHBOUR_ID, serviceId: HAIRCUT.id, staffChoice: "kuba", slot },
  ])("refuses a service or a person from another salon", async (request) => {
    expect((await holdSlot(request)).kind).toBe("taken");
  });

  it("does not find a salon that does not exist", async () => {
    expect(await findAvailability("nie-ma")).toBeNull();
  });
});

describe("catalogue", () => {
  it("shows every salon with its own nearest slot", async () => {
    const cards = await loadCatalogue();

    expect(cards.map(({ salon }) => salon.id).sort()).toEqual([NEIGHBOUR_ID, SALON_ID].sort());
    expect(cards.every(({ services }) => services.some(({ nearest }) => nearest !== null))).toBe(true);
  });
});
