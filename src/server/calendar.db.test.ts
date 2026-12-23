import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Visit } from "@/features/calendar/visit";
import { changeVisits } from "./calendar";
import { db } from "./db";
import { resetSalon, SALON_ID } from "./test-salon";
import { finishVisit, holdSlot, loadVisits } from "./visits";

const ADAM: Visit = {
  id: "3f0c7a52-3d1b-4c55-9a51-0d6f0f6f2b11",
  date: "2027-01-14",
  staffId: "kuba",
  start: 870,
  end: 915,
  pauseAfter: 0,
  serviceId: "cut",
  serviceName: "Strzyżenie męskie",
  price: 90,
  deposit: 20,
  client: "Adam Nowak",
  email: "adam@example.com",
  depositPaid: true,
  paidByCard: false,
  finished: false,
};

const OTHER_ID = "8a4f8f0e-6d0f-4a52-8d0c-5a0a4f2f9c22";

beforeEach(async () => {
  await resetSalon();
  await changeVisits(SALON_ID, ADAM.date, { kind: "add", visit: ADAM });
});

afterAll(async () => {
  await db.$disconnect();
});

describe("saving calendar changes", () => {
  it("saves a moved visit together with its new end", async () => {
    const { problem } = await changeVisits(SALON_ID, ADAM.date, {
      kind: "move",
      id: ADAM.id,
      staffId: "igor",
      start: 900,
    });
    const row = await db.visit.findUniqueOrThrow({ where: { id: ADAM.id } });

    expect(problem).toBeNull();
    expect(row).toMatchObject({ staffId: "igor", startMinute: 900, endMinute: 945 });
  });

  it("cancels a visit and restores it with the client's email", async () => {
    await changeVisits(SALON_ID, ADAM.date, { kind: "cancel", id: ADAM.id });
    expect(await loadVisits({ salonId: SALON_ID })).toEqual([]);

    await changeVisits(SALON_ID, ADAM.date, { kind: "add", visit: ADAM });
    expect(await loadVisits({ salonId: SALON_ID })).toEqual([ADAM]);
  });

  it("checks the saved visits, not what the browser remembers", async () => {
    const other = { ...ADAM, id: OTHER_ID, client: "Ewa", start: 900, end: 945 };
    const { problem, visits } = await changeVisits(SALON_ID, ADAM.date, { kind: "add", visit: other });

    expect(problem).toBe("Ten termin zajmuje już Adam Nowak, 14:30");
    expect(visits).toEqual([ADAM]);
  });

  it("refuses a visit for a service that does not exist", async () => {
    const visit = { ...ADAM, id: OTHER_ID, serviceId: "gone", start: 600, end: 645 };
    const { problem } = await changeVisits(SALON_ID, ADAM.date, { kind: "add", visit });

    expect(problem).toBe("Tej usługi już nie ma w cenniku.");
  });

  it("does not take a slot that a client is paying for", async () => {
    await holdSlot({
      salonId: SALON_ID,
      serviceId: "cut",
      staffChoice: "kuba",
      slot: { date: "2027-01-14", start: 960 },
    });

    const { problem } = await changeVisits(SALON_ID, ADAM.date, {
      kind: "move",
      id: ADAM.id,
      staffId: "kuba",
      start: 945,
    });

    expect(problem).toBe("Klient właśnie rezerwuje ten termin przez internet.");
  });

  it("finishes a visit once and then protects it from changes", async () => {
    expect(await finishVisit(ADAM.id, "kuba")).toBe(true);
    expect(await finishVisit(ADAM.id, "kuba")).toBe(false);

    const { problem, visits } = await changeVisits(SALON_ID, ADAM.date, { kind: "cancel", id: ADAM.id });

    expect(problem).toBe("Zakończonej wizyty nie można już zmienić.");
    expect(visits).toEqual([{ ...ADAM, finished: true }]);
  });

  it("does not let one person finish someone else's visit", async () => {
    expect(await finishVisit(ADAM.id, "igor")).toBe(false);
    expect(await loadVisits({ salonId: SALON_ID })).toEqual([ADAM]);
  });

  it("loads only the visits of one person on one day", async () => {
    expect(await loadVisits({ date: "2027-01-14", staffId: "kuba" })).toEqual([ADAM]);
    expect(await loadVisits({ date: "2027-01-14", staffId: "igor" })).toEqual([]);
  });
});

describe("the calendar week", () => {
  const nextMonday = { ...ADAM, id: OTHER_ID, date: "2027-01-18" } as const;

  beforeEach(async () => {
    await changeVisits(SALON_ID, nextMonday.date, { kind: "add", visit: nextMonday });
  });

  it("comes back without visits from other weeks", async () => {
    const move = { kind: "move", id: ADAM.id, staffId: "kuba", start: 900 } as const;
    const { problem, visits } = await changeVisits(SALON_ID, "2027-01-11", move);

    expect(problem).toBeNull();
    expect(visits).toMatchObject([{ id: ADAM.id, start: 900 }]);
  });

  it("does not change a visit outside the shown week", async () => {
    const { problem } = await changeVisits(SALON_ID, ADAM.date, {
      kind: "cancel",
      id: nextMonday.id,
    });

    expect(problem).not.toBeNull();
    expect(await loadVisits({ salonId: SALON_ID })).toHaveLength(2);
  });

  it("starts on Monday and ends before the next one", async () => {
    const range = { from: "2027-01-14", before: "2027-01-18" } as const;

    expect(await loadVisits({ salonId: SALON_ID, ...range })).toMatchObject([{ id: ADAM.id }]);
  });
});
