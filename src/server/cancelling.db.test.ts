import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { IsoDate } from "@/lib/dates";
import { toDate } from "@/lib/dates";
import { changeVisits } from "./calendar";
import { cancelOwnVisit, findMovable, moveOwnVisit } from "./client-visits";
import { db } from "./db";
import { changeShifts } from "./schedule";
import { resetSalon, SALON_ID } from "./test-salon";
import { holdSlot, loadBusyTimes, loadClientVisits, loadVisits } from "./visits";

const stripe = vi.hoisted(() => ({ refunds: [] as string[], broken: false }));

vi.mock("./stripe", () => ({
  refundPayment: async (id: string) => {
    if (stripe.broken) throw new Error("Stripe is down");

    stripe.refunds.push(id);
  },
}));

const EWA = "ewa";
const DAY = "2027-01-15";
const TODAY_LATER = { date: "2027-01-13", start: 1050 } as const;
const NOT_REFUNDED = "Nie udało się zwrócić zaliczki, więc wizyta zostaje. Spróbuj za chwilę.";

type Booking = { date?: IsoDate; start?: number; paymentId?: string | null; clientId?: string };

async function book(booking: Booking = {}) {
  const { date = DAY, start = 600, paymentId = "pi_ewa", clientId = EWA } = booking;
  const { id } = await db.visit.create({
    data: {
      date: toDate(date),
      startMinute: start,
      endMinute: start + 45,
      staffId: "kuba",
      serviceId: "cut",
      serviceName: "Strzyżenie męskie",
      price: 90,
      deposit: 20,
      depositPaid: true,
      paymentId,
      clientId,
      clientName: "Ewa Lis",
    },
  });

  return id;
}

beforeEach(async () => {
  stripe.refunds.length = 0;
  stripe.broken = false;
  await resetSalon();
  await db.user.deleteMany();
  await db.user.createMany({
    data: [EWA, "jan"].map((id) => ({ id, name: id, email: `${id}@example.com`, role: "client" })),
  });
});

afterAll(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("a client who cancels", () => {
  it("gets the deposit back and frees the slot", async () => {
    const id = await book();

    expect(await cancelOwnVisit(EWA, id)).toBeNull();
    expect(stripe.refunds).toEqual(["pi_ewa"]);
    expect(await loadVisits({ salonId: SALON_ID })).toEqual([]);
    expect(await loadBusyTimes(SALON_ID)).toEqual([]);
    expect(await loadClientVisits(EWA)).toMatchObject([{ cancelled: true, refunded: true }]);
    await expect(book({ paymentId: "pi_next" })).resolves.toBeDefined();
  });

  it("loses the deposit less than 24 hours before the visit", async () => {
    const id = await book(TODAY_LATER);

    expect(await cancelOwnVisit(EWA, id)).toBeNull();
    expect(stripe.refunds).toEqual([]);
    expect(await loadClientVisits(EWA)).toMatchObject([{ cancelled: true, refunded: false }]);
  });

  it.each([
    [739, false],
    [740, true],
  ])("starting tomorrow at minute %i gets a refund: %s", async (start, refunded) => {
    await cancelOwnVisit(EWA, await book({ date: "2027-01-14", start }));

    expect(await loadClientVisits(EWA)).toMatchObject([{ refunded }]);
  });

  it("keeps the visit when Stripe does not accept the refund, and can try again", async () => {
    const id = await book();

    stripe.broken = true;
    expect(await cancelOwnVisit(EWA, id)).toBe(NOT_REFUNDED);
    expect(await loadVisits({ salonId: SALON_ID })).toHaveLength(1);

    stripe.broken = false;
    expect(await cancelOwnVisit(EWA, id)).toBeNull();
  });

  it("cannot cancel twice, after the visit, or for someone else", async () => {
    const gone = "Tej wizyty nie można już zmienić.";
    const id = await book();
    const past = await book({ date: "2027-01-12", paymentId: "pi_past" });

    expect(await cancelOwnVisit("jan", id)).toBe(gone);
    expect(await cancelOwnVisit(EWA, past)).toBe(gone);
    expect(await cancelOwnVisit(EWA, id)).toBeNull();
    expect(await cancelOwnVisit(EWA, id)).toBe(gone);
    expect(stripe.refunds).toEqual(["pi_ewa"]);
  });
});

describe("an owner who cancels", () => {
  it("always gives a card deposit back, even on the same day", async () => {
    const id = await book(TODAY_LATER);
    const { problem, visits } = await changeVisits(SALON_ID, DAY, { kind: "cancel", id });

    expect(problem).toBeNull();
    expect(visits).toEqual([]);
    expect(stripe.refunds).toEqual(["pi_ewa"]);
  });

  it("cannot bring back a visit that was already refunded", async () => {
    const id = await book();
    const [visit] = await loadVisits({ salonId: SALON_ID });

    await changeVisits(SALON_ID, DAY, { kind: "cancel", id });

    const { visits } = await changeVisits(SALON_ID, DAY, { kind: "add", visit });

    expect(visits).toEqual([]);
  });

  it("keeps the client's account on a visit restored with undo", async () => {
    const id = await book({ paymentId: null });
    const [visit] = await loadVisits({ salonId: SALON_ID });

    await changeVisits(SALON_ID, DAY, { kind: "cancel", id });
    await changeVisits(SALON_ID, DAY, { kind: "add", visit });

    expect(await loadClientVisits(EWA)).toMatchObject([{ id, cancelled: false }]);
  });

  it("sees the visit again when the refund fails", async () => {
    const id = await book();

    stripe.broken = true;

    const { problem, visits } = await changeVisits(SALON_ID, DAY, { kind: "cancel", id });

    expect(problem).toBe(NOT_REFUNDED);
    expect(visits).toHaveLength(1);
  });

  it("can change shifts once the visit is cancelled", async () => {
    const id = await book();
    const dayOff = [{ staffId: "kuba", date: DAY, shift: null }] as const;

    expect(await changeShifts(SALON_ID, dayOff)).not.toBeNull();
    await cancelOwnVisit(EWA, id);
    expect(await changeShifts(SALON_ID, dayOff)).toBeNull();
  });
});

describe("a client who moves a visit", () => {
  const later = { date: "2027-01-18", start: 600 } as const;

  it("keeps the price and the paid deposit", async () => {
    const id = await book();

    await db.service.update({ where: { id: "cut" }, data: { price: 200, minutes: 60 } });

    expect(await moveOwnVisit(EWA, { id, staffChoice: "marta", slot: later })).toBeNull();
    expect(await loadClientVisits(EWA)).toMatchObject([
      { ...later, end: 645, staffId: "marta", price: 90, depositPaid: true },
    ]);
    expect(stripe.refunds).toEqual([]);
  });

  it("may take a slot that overlaps the old one", async () => {
    const id = await book({ start: 645 });
    const slot = { date: DAY, start: 690 } as const;

    expect(await moveOwnVisit(EWA, { id, staffChoice: "kuba", slot })).toBeNull();
  });

  it("cannot take a busy slot, a break or a time outside the grid", async () => {
    const id = await book();

    await holdSlot({ salonId: SALON_ID, serviceId: "cut", staffChoice: "kuba", slot: later });

    for (const slot of [later, { date: DAY, start: 780 }, { date: DAY, start: 607 }] as const) {
      const problem = await moveOwnVisit(EWA, { id, staffChoice: "kuba", slot });

      expect(problem).toBe("Ktoś właśnie zajął ten termin. Wybierz inny.");
    }
  });

  it("cannot move it less than 24 hours before, or move someone else's", async () => {
    const id = await book(TODAY_LATER);
    const move = { id, staffChoice: "any", slot: later };

    expect(await findMovable(EWA, id)).toBeNull();
    expect(await moveOwnVisit(EWA, move)).toContain("mniej niż 24 godziny");
    expect(await moveOwnVisit("jan", move)).toBe("Tej wizyty nie można już zmienić.");
  });
});
