import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DEMO_PLAN } from "@/data/demo-plan";
import { STAFF_IDS } from "@/data/salon";
import type { SlotRequest } from "@/features/booking/availability";
import type { ServiceValues } from "@/features/services/catalog";
import { toDate } from "@/lib/dates";
import { changeVisits } from "./calendar";
import { db } from "./db";
import { addService, archiveService, loadPlan, loadServices, updateService } from "./salon";
import {
  changeOpening,
  changeShifts,
  copyToNextWeek,
  decideLeave,
  loadLeaves,
  loadSchedule,
  requestLeave,
  withdrawLeave,
} from "./schedule";
import { resetSalon } from "./test-salon";
import { confirmHold, holdSlot, loadBusyTimes, loadVisits } from "./visits";

const DAY = "2027-01-14";
const ONE_DAY = { from: DAY, to: DAY } as const;
const BLOCKED = "Jedną wizytę trzeba najpierw przełożyć.";
const REQUEST: SlotRequest = {
  serviceId: "cut",
  staffChoice: "kuba",
  slot: { date: DAY, start: 870 },
};
const CUT: ServiceValues = {
  name: "Strzyżenie męskie",
  minutes: 45,
  price: 90,
  deposit: 20,
  pauseAfter: 0,
  staff: STAFF_IDS,
};

async function book() {
  const result = await holdSlot(REQUEST);

  if (result.kind !== "held") throw new Error("Expected the slot to be free");

  await confirmHold(result.visitId, { name: "Adam Nowak", email: "adam@example.com", accountId: null });

  return result.visitId;
}

beforeEach(resetSalon);

afterAll(async () => {
  await db.$disconnect();
});

describe("services", () => {
  it("starts with the demo price list and usual hours", async () => {
    expect(await loadPlan()).toEqual(DEMO_PLAN);
  });

  it("keeps the agreed price of a visit after the price list changes", async () => {
    await book();
    await updateService("cut", { ...CUT, name: "Strzyżenie", price: 120, minutes: 60 });

    const [visit] = await loadVisits();

    expect(visit).toMatchObject({ serviceName: "Strzyżenie męskie", price: 90, end: 915 });
  });

  it("removes a service from booking but keeps its visits", async () => {
    const id = await book();

    await archiveService("cut");

    const { problem } = await changeVisits({ kind: "move", id, staffId: "igor", start: 900 });

    expect((await loadServices()).map((service) => service.id)).not.toContain("cut");
    expect((await holdSlot({ ...REQUEST, staffChoice: "any" })).kind).toBe("taken");
    expect(await updateService("cut", CUT)).toBe(false);
    expect(problem).toBeNull();
  });

  it("does not let clients book a service that is not offered online", async () => {
    const serviceId = await addService(CUT);

    expect((await holdSlot({ ...REQUEST, serviceId })).kind).toBe("taken");
  });

  it("blocks the pause after a visit, also in the database itself", async () => {
    await updateService("cut", { ...CUT, pauseAfter: 15 });
    await book();

    const duringPause = db.visit.create({
      data: {
        staffId: "kuba",
        date: toDate(DAY),
        serviceId: "cut",
        serviceName: "Strzyżenie męskie",
        price: 90,
        deposit: 20,
        startMinute: 915,
        endMinute: 960,
      },
    });

    await expect(duringPause).rejects.toThrow("23P01");
    expect(await loadBusyTimes()).toEqual([{ staffId: "kuba", date: DAY, start: 870, end: 930 }]);
  });

  it("does not mark a deposit as paid when the service has none", async () => {
    await updateService("cut", { ...CUT, deposit: 0 });
    await book();

    expect((await loadVisits())[0].depositPaid).toBe(false);
  });
});

describe("shifts and opening hours", () => {
  it("closes booking on a day off and opens it on an added shift", async () => {
    const tuesday: SlotRequest = { ...REQUEST, slot: { date: "2027-01-19", start: 600 } };

    expect((await holdSlot(tuesday)).kind).toBe("taken");

    await changeShifts([
      { staffId: "kuba", date: "2027-01-19", shift: { start: 600, end: 900 } },
      { staffId: "kuba", date: DAY, shift: null },
    ]);

    expect((await holdSlot(tuesday)).kind).toBe("held");
    expect((await holdSlot(REQUEST)).kind).toBe("taken");
  });

  it("refuses a day off and shorter opening hours while a visit is booked", async () => {
    await book();

    const opening = { ...DEMO_PLAN.opening, weekdays: { start: 600, end: 840 } };

    expect(await changeShifts([{ staffId: "kuba", date: DAY, shift: null }])).toBe(BLOCKED);
    expect(await changeOpening(opening)).toBe(BLOCKED);
    expect(await loadPlan()).toEqual(DEMO_PLAN);
  });

  it("counts a client who is still paying", async () => {
    await holdSlot(REQUEST);

    expect(await changeShifts([{ staffId: "kuba", date: DAY, shift: null }])).toBe(BLOCKED);
  });

  it("copies a changed week to the next one", async () => {
    const shift = { start: 720, end: 1140 };

    await changeShifts([{ staffId: "kuba", date: "2027-01-12", shift }]);
    expect(await copyToNextWeek("2027-01-13")).toBeNull();

    const { shiftChanges } = await loadPlan();

    expect(shiftChanges).toContainEqual({ staffId: "kuba", date: "2027-01-19", shift });
  });
});

describe("leave", () => {
  it("goes from a request to days off that block booking", async () => {
    expect(await requestLeave("kuba", ONE_DAY)).toBeNull();
    expect(await requestLeave("kuba", ONE_DAY)).toBe("Masz już prośbę o urlop w tych dniach.");
    expect((await loadPlan()).daysOff).toEqual([]);

    const [{ id }] = await loadLeaves("kuba");

    expect(await decideLeave(id, "approved")).toBeNull();
    expect((await holdSlot(REQUEST)).kind).toBe("taken");
    expect(await withdrawLeave(id, "kuba")).toBe(false);
  });

  it("cannot be approved until the visits are moved", async () => {
    const visitId = await book();

    await requestLeave("kuba", ONE_DAY);

    const [leave] = (await loadSchedule()).leaves;

    expect(leave.blocking).toEqual([{ staffId: "kuba", date: DAY, start: 870, end: 915 }]);
    expect(await decideLeave(leave.id, "approved")).toBe(BLOCKED);

    await changeVisits({ kind: "move", id: visitId, staffId: "igor", start: 900 });
    expect(await decideLeave(leave.id, "approved")).toBeNull();
  });

  it("can be withdrawn only by the person who asked", async () => {
    await requestLeave("kuba", ONE_DAY);

    const [{ id }] = await loadLeaves();

    expect(await withdrawLeave(id, "igor")).toBe(false);
    expect(await withdrawLeave(id, "kuba")).toBe(true);
    expect(await decideLeave(id, "approved")).toBe("Tej prośby już nie ma.");
  });
});
