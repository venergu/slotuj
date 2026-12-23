import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SlotRequest } from "@/features/booking/availability";
import { toDate, type IsoDate } from "@/lib/dates";
import { db } from "./db";
import { resetSalon, SALON_ID } from "./test-salon";
import { holdSlot } from "./visits";

const CLIENTS_AT_ONCE = 8;

type SavedVisit = {
  staffId?: "kuba" | "marta";
  date?: IsoDate;
  startMinute: number;
  endMinute: number;
};

function save({ staffId = "kuba", date = "2027-01-15", startMinute, endMinute }: SavedVisit) {
  return db.visit.create({
    data: {
      staffId,
      date: toDate(date),
      serviceId: "cut",
      serviceName: "Strzyżenie męskie",
      price: 90,
      deposit: 20,
      startMinute,
      endMinute,
    },
  });
}

function reserveTogether(request: SlotRequest) {
  return Promise.all(Array.from({ length: CLIENTS_AT_ONCE }, () => holdSlot(request)));
}

async function openAllConnections() {
  await Promise.all(
    Array.from({ length: CLIENTS_AT_ONCE }, () => db.$executeRaw`SELECT pg_sleep(0.1)`),
  );
}

beforeAll(openAllConnections);

beforeEach(async () => {
  await resetSalon();
  await save({ startMinute: 600, endMinute: 645 });
});

afterAll(async () => {
  await db.$disconnect();
});

describe("double booking", () => {
  it("gives a slot to only one of eight clients who click together", async () => {
    const results = await reserveTogether({
      salonId: SALON_ID,
      serviceId: "cut",
      staffChoice: "kuba",
      slot: { date: "2027-01-14", start: 870 },
    });

    expect(results.filter(({ kind }) => kind === "held")).toHaveLength(1);
  });

  it("spreads clients without a preference between the people who are free", async () => {
    const results = await reserveTogether({
      salonId: SALON_ID,
      serviceId: "cut",
      staffChoice: "any",
      slot: { date: "2027-01-14", start: 870 },
    });
    const staff = results.flatMap((result) =>
      result.kind === "held" ? [result.reservation.staffId] : [],
    );

    expect(staff.sort()).toEqual(["igor", "kuba"]);
  });

  it("refuses a visit that overlaps by 15 minutes", async () => {
    await expect(save({ startMinute: 630, endMinute: 675 })).rejects.toThrow("23P01");
  });

  it("allows a visit that starts exactly when the previous one ends", async () => {
    await expect(save({ startMinute: 645, endMinute: 690 })).resolves.toBeDefined();
  });

  it("allows the same time for someone else", async () => {
    await expect(
      save({ staffId: "marta", startMinute: 600, endMinute: 645 }),
    ).resolves.toBeDefined();
  });

  it("allows the same time on another day", async () => {
    await expect(
      save({ date: "2027-01-18", startMinute: 600, endMinute: 645 }),
    ).resolves.toBeDefined();
  });
});
