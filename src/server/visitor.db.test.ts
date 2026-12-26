import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { SlotRequest } from "@/features/booking/availability";
import { db } from "./db";
import { releaseUnpaid } from "./payments";
import { resetSalon, SALON_ID } from "./test-salon";
import { forgetVisitors } from "./visitor";
import { holdSlot } from "./visits";

const STARTS = [600, 645, 690, 735, 810, 855, 900, 945];

function request(start: number, date: SlotRequest["slot"]["date"] = "2027-01-14"): SlotRequest {
  return { salonId: SALON_ID, serviceId: "cut", staffChoice: "any", slot: { date, start } };
}

const kinds = async (holds: ReturnType<typeof holdSlot>[]) =>
  (await Promise.all(holds)).map(({ kind }) => kind);

beforeEach(resetSalon);

afterAll(async () => {
  await resetSalon();
  await db.$disconnect();
});

describe("the hour of a visit", () => {
  it("cannot be one that no page offers", async () => {
    expect((await holdSlot(request(607))).kind).toBe("taken");
    expect((await holdSlot(request(615))).kind).toBe("held");
  });
});

describe("one visitor", () => {
  it("holds at most five slots, also when all requests come at once", async () => {
    const results = await kinds(STARTS.map((start) => holdSlot(request(start), "ola")));

    expect(results.filter((kind) => kind === "tooMany")).toHaveLength(3);
    expect(await db.visit.count({ where: { visitor: "ola" } })).toBe(5);
  });

  it("does not take that right away from others", async () => {
    await kinds(STARTS.slice(0, 5).map((start) => holdSlot(request(start), "ola")));

    expect((await holdSlot(request(900), "jan")).kind).toBe("held");
    expect((await holdSlot(request(945), "ola")).kind).toBe("tooMany");
  });

  it("can choose again after giving a slot back or letting it expire", async () => {
    const holds = [];

    for (const start of STARTS.slice(0, 5)) holds.push(await holdSlot(request(start), "ola"));

    const [first, second] = holds;

    if (first.kind !== "held" || second.kind !== "held") throw new Error("Expected two holds");

    await releaseUnpaid(first.visitId);
    expect((await holdSlot(request(900), "ola")).kind).toBe("held");
    expect((await holdSlot(request(945), "ola")).kind).toBe("tooMany");

    await db.visit.update({ where: { id: second.visitId }, data: { heldUntil: new Date(0) } });
    expect((await holdSlot(request(945), "ola")).kind).toBe("held");
  });

  it("makes at most twenty bookings in an hour", async () => {
    await db.visit.createMany({
      data: Array.from({ length: 20 }, (_, index) => ({
        date: new Date(Date.UTC(2028, 0, index + 1)),
        startMinute: 600,
        endMinute: 645,
        staffId: "kuba",
        serviceId: "cut",
        serviceName: "Strzyżenie męskie",
        price: 90,
        deposit: 0,
        visitor: "ola",
      })),
    });
    expect((await holdSlot(request(900), "ola")).kind).toBe("tooMany");

    await db.visit.updateMany({ data: { createdAt: new Date(Date.now() - 61 * 60_000) } });
    expect((await holdSlot(request(900), "ola")).kind).toBe("held");
  });

  it("is forgotten after a day", async () => {
    await holdSlot(request(600), "ola");
    await holdSlot(request(900), "jan");
    await db.visit.updateMany({
      where: { visitor: "ola" },
      data: { createdAt: new Date(Date.now() - 25 * 60 * 60_000) },
    });
    await forgetVisitors();

    const left = await db.visit.findMany({ select: { visitor: true } });

    expect(left.map(({ visitor }) => visitor).sort()).toEqual(["jan", null]);
  });
});
