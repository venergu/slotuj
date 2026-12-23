import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { SlotRequest } from "@/features/booking/availability";
import { db } from "./db";
import { resetSalon, SALON_ID } from "./test-salon";
import { confirmHold, holdSlot, loadBusyTimes, loadVisits, releaseHold } from "./visits";

const REQUEST: SlotRequest = {
  salonId: SALON_ID,
  serviceId: "cut",
  staffChoice: "kuba",
  slot: { date: "2027-01-14", start: 870 },
};
const ADAM = { name: " Adam Nowak ", email: "adam@example.com", accountId: null };

async function hold(request = REQUEST) {
  const result = await holdSlot(request);

  if (result.kind !== "held") throw new Error("Expected the slot to be free");

  return result;
}

beforeEach(resetSalon);

afterAll(async () => {
  await db.$disconnect();
});

describe("holding a slot", () => {
  it("makes the slot busy but keeps it out of the calendar", async () => {
    await hold();

    expect(await loadBusyTimes(SALON_ID)).toEqual([
      { staffId: "kuba", date: "2027-01-14", start: 870, end: 915 },
    ]);
    expect(await loadVisits({ salonId: SALON_ID })).toEqual([]);
  });

  it("refuses a slot that is already held", async () => {
    await hold();

    expect((await holdSlot(REQUEST)).kind).toBe("taken");
  });

  it("picks someone who is free when the client has no preference", async () => {
    await hold();

    const { reservation } = await hold({ ...REQUEST, staffChoice: "any" });

    expect(reservation.staffId).toBe("igor");
  });

  it("frees the slot after the hold runs out", async () => {
    const { visitId } = await hold();

    await db.visit.update({ where: { id: visitId }, data: { heldUntil: new Date(0) } });

    expect(await loadBusyTimes(SALON_ID)).toEqual([]);
    expect((await hold()).visitId).not.toBe(visitId);
    expect(await confirmHold(visitId, ADAM)).toBe(false);
  });
});

describe("finishing a booking", () => {
  it("puts a paid visit in the calendar", async () => {
    const { visitId } = await hold();

    expect(await confirmHold(visitId, ADAM)).toBe(true);
    expect(await loadVisits({ salonId: SALON_ID })).toEqual([
      {
        id: visitId,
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
      },
    ]);
  });

  it("releases a held slot but never a paid visit", async () => {
    const first = await hold();

    await releaseHold(first.visitId);
    expect(await loadBusyTimes(SALON_ID)).toEqual([]);

    const second = await hold();

    await confirmHold(second.visitId, ADAM);
    await releaseHold(second.visitId);
    expect(await loadVisits({ salonId: SALON_ID })).toHaveLength(1);
  });
});
