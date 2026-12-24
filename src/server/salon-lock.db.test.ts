import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_PLAN } from "@/data/demo-plan";
import type { Visit } from "@/features/calendar/visit";
import { leftOutside } from "@/features/schedule/schedule";
import { toDate } from "@/lib/dates";
import { changeVisits } from "./calendar";
import { moveOwnVisit } from "./client-visits";
import { db, type Source } from "./db";
import { loadPlan } from "./salon";
import { whileBooking, whilePlanning } from "./salon-lock";
import { changeOpening, changeShifts, decideLeave, loadLeaves, requestLeave } from "./schedule";
import { removeMember, updateMember } from "./team";
import { resetSalon, SALON_ID } from "./test-salon";
import { confirmHold, holdSlot, loadBusyTimes, loadVisits } from "./visits";

const DAY = "2027-01-14";
const NEXT_DAY = "2027-01-15";
const EWA = "ewa";
const VISIT_ID = "3f0c7a52-3d1b-4c55-9a51-0d6f0f6f2b11";
const BLOCKED = "Jedną wizytę trzeba najpierw przełożyć.";
const DAY_OFF = { staffId: "kuba", date: DAY, shift: null } as const;
const REQUEST = {
  salonId: SALON_ID,
  serviceId: "cut",
  staffChoice: "kuba",
  slot: { date: DAY, start: 870 },
} as const;
const VISIT: Visit = {
  id: VISIT_ID,
  date: DAY,
  staffId: "kuba",
  start: 870,
  end: 915,
  pauseAfter: 0,
  serviceId: "cut",
  serviceName: "Strzyżenie męskie",
  price: 90,
  deposit: 20,
  client: "Ewa Lis",
  email: "ewa@example.com",
  depositPaid: false,
  paidByCard: false,
  finished: false,
};

type Row = { staffId?: string; date?: typeof DAY | typeof NEXT_DAY; heldUntil?: Date };

async function insertVisit(source: Source, { staffId = "kuba", date = DAY, heldUntil }: Row = {}) {
  await source.visit.create({
    data: {
      id: VISIT_ID,
      staffId,
      date: toDate(date),
      serviceId: "cut",
      serviceName: "Strzyżenie męskie",
      price: 90,
      deposit: 20,
      startMinute: 870,
      endMinute: 915,
      clientId: EWA,
      heldUntil,
    },
  });
}

async function giveDayOff(source: Source) {
  await source.shiftChange.create({ data: { staffId: "kuba", date: toDate(DAY) } });
}

async function someoneWaits() {
  await vi.waitFor(async () => {
    const [{ waiting }] = await db.$queryRaw<[{ waiting: bigint }]>`
      SELECT count(*) AS waiting FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'`;

    expect(Number(waiting)).toBeGreaterThan(0);
  }, 2000);
}

type Side = typeof whileBooking;

async function runDuring<Result>(
  side: Side,
  change: (source: Source) => Promise<void>,
  act: () => Promise<Result>,
): Promise<Result> {
  let late: Promise<Result> | undefined;

  await side(SALON_ID, async (transaction) => {
    await change(transaction);
    late = act();
    late.catch(() => {});
    await someoneWaits();
  });

  if (!late) throw new Error("Expected the second change to start");

  return late;
}

beforeEach(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.user.create({
    data: { id: EWA, name: "Ewa Lis", email: "ewa@example.com", role: "client" },
  });
});

afterAll(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("booking while the owner gives a day off", () => {
  it("refuses a client who picks a slot", async () => {
    const result = await runDuring(whilePlanning, giveDayOff, () => holdSlot(REQUEST));

    expect(result.kind).toBe("taken");
    expect(await loadBusyTimes(SALON_ID)).toEqual([]);
  });

  it("refuses a client who moves a visit", async () => {
    await insertVisit(db, { date: NEXT_DAY });

    const problem = await runDuring(whilePlanning, giveDayOff, () =>
      moveOwnVisit(EWA, { id: VISIT_ID, staffChoice: "kuba", slot: REQUEST.slot }),
    );

    expect(problem).toBe("Ktoś właśnie zajął ten termin. Wybierz inny.");
    expect(await loadVisits({ salonId: SALON_ID })).toMatchObject([{ date: NEXT_DAY }]);
  });

  it("refuses a visit added in the calendar", async () => {
    const { problem, visits } = await runDuring(whilePlanning, giveDayOff, () =>
      changeVisits(SALON_ID, DAY, { kind: "add", visit: VISIT }),
    );

    expect(problem).not.toBeNull();
    expect(visits).toEqual([]);
  });

  it("refuses a visit moved in the calendar", async () => {
    await insertVisit(db, { staffId: "igor" });

    const { problem, visits } = await runDuring(whilePlanning, giveDayOff, () =>
      changeVisits(SALON_ID, DAY, { kind: "move", id: VISIT_ID, staffId: "kuba", start: 870 }),
    );

    expect(problem).not.toBeNull();
    expect(visits).toMatchObject([{ staffId: "igor" }]);
  });
});

describe("changing the plan while a client books", () => {
  const book = (source: Source) => insertVisit(source);

  it.each([
    ["a day off", () => changeShifts(SALON_ID, [DAY_OFF])],
    [
      "shorter opening hours",
      () =>
        changeOpening(SALON_ID, { ...DEMO_PLAN.opening, weekdays: { start: 600, end: 840 } }),
    ],
    [
      "other usual hours",
      () =>
        updateMember(SALON_ID, "kuba", { name: "Kuba", pause: null, week: Array(7).fill(null) }),
    ],
    ["removing the person", () => removeMember(SALON_ID, "kuba")],
  ])("refuses %s", async (_, change) => {
    const before = await loadPlan(SALON_ID);

    expect(await runDuring(whileBooking, book, change)).toBe(BLOCKED);
    expect(await loadPlan(SALON_ID)).toEqual(before);
  });

  it("refuses to approve leave", async () => {
    await requestLeave("kuba", { from: DAY, to: DAY });

    const [{ id }] = await loadLeaves("kuba");

    expect(await runDuring(whileBooking, book, () => decideLeave(SALON_ID, id, "approved"))).toBe(
      BLOCKED,
    );
    expect((await loadLeaves("kuba"))[0].status).toBe("pending");
  });
});

describe("the salon lock", () => {
  it("lets two clients book at once", async () => {
    const inside = await whileBooking(SALON_ID, () =>
      holdSlot({ ...REQUEST, staffChoice: "igor" }),
    );

    expect(inside.kind).toBe("held");
  });

  it("never leaves a visit outside working hours in a real race", async () => {
    const starts = [600, 645, 690, 870, 915, 960];
    const [problem] = await Promise.all([
      changeShifts(SALON_ID, [DAY_OFF]),
      ...starts.map((start) => holdSlot({ ...REQUEST, slot: { date: DAY, start } })),
    ]);
    const busy = await loadBusyTimes(SALON_ID);

    expect(leftOutside(DEMO_PLAN, await loadPlan(SALON_ID), busy)).toEqual([]);
    expect(problem === null).toBe(busy.length === 0);
  });

  it("drops an expired hold, so a late payment cannot bring it back", async () => {
    await insertVisit(db, { heldUntil: new Date(Date.now() - 1000) });

    expect(await changeShifts(SALON_ID, [DAY_OFF])).toBeNull();
    expect(
      await confirmHold(VISIT_ID, { name: "Ewa Lis", email: "ewa@example.com", accountId: EWA }),
    ).toBe(false);
  });
});
