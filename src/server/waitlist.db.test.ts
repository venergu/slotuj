import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Wish } from "@/features/waitlist/wait";
import { toDate } from "@/lib/dates";
import { changeVisits } from "./calendar";
import { cancelOwnVisit, moveOwnVisit } from "./client-visits";
import { db } from "./db";
import { bookVisit } from "./payments";
import { hideSalon } from "./salon";
import { resetSalon, SALON_ID } from "./test-salon";
import { holdSlot } from "./visits";
import { addWait, loadMyWaits, loadWaitingDays, removePastWaits, removeWait, tellWaiting } from "./waitlist";

const DAY = "2027-01-14";
const EWA = "ewa";
const JAN = "jan";
const WISH: Wish = {
  salonId: SALON_ID,
  serviceId: "cut",
  staffChoice: "kuba",
  date: DAY,
  part: "evening",
};

vi.hoisted(() => {
  process.env.STRIPE_SECRET_KEY = "";
});

let folder = "";

async function fillEvening(): Promise<string[]> {
  const rows = await db.visit.createManyAndReturn({
    data: [960, 1005, 1050, 1095].map((start) => ({
      date: toDate(DAY),
      startMinute: start,
      endMinute: start + 45,
      staffId: "kuba",
      serviceId: "cut",
      serviceName: "Strzyżenie męskie",
      price: 90,
      deposit: 0,
      clientId: JAN,
      clientName: "Jan Lis",
    })),
    select: { id: true, startMinute: true },
  });

  return rows.sort((a, b) => a.startMinute - b.startMinute).map(({ id }) => id);
}

const freeFor = async (clientId: string) => (await loadMyWaits(clientId)).map(({ free }) => free);

async function readEmails(count: number): Promise<string[]> {
  await vi.waitFor(async () => expect(await readdir(folder)).toHaveLength(count), 3000);

  const files = (await readdir(folder)).sort();

  return Promise.all(files.map((file) => readFile(path.join(folder, file), "utf8")));
}

beforeEach(async () => {
  process.env.EMAIL_FOLDER = "";
  await resetSalon();
  await db.user.deleteMany();
  await db.user.createMany({
    data: [EWA, JAN].map((id) => ({
      id,
      name: `${id === EWA ? "Ewa" : "Jan"} Lis`,
      email: `${id}@example.com`,
      emailVerified: true,
    })),
  });

  if (folder) await rm(folder, { recursive: true, force: true });

  folder = await mkdtemp(path.join(tmpdir(), "slotuj-waits-"));
});

afterAll(async () => {
  process.env.EMAIL_FOLDER = "";
  await rm(folder, { recursive: true, force: true });
  await resetSalon();
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("waiting for a slot", () => {
  it("lights up when someone cancels", async () => {
    const [, second] = await fillEvening();

    expect(await addWait(EWA, WISH)).toBeNull();
    expect(await freeFor(EWA)).toEqual([[]]);

    await cancelOwnVisit(JAN, second);
    expect(await freeFor(EWA)).toEqual([[1005]]);
  });

  it("goes dark again when someone else takes the slot", async () => {
    const [first] = await fillEvening();

    await addWait(EWA, WISH);
    await cancelOwnVisit(JAN, first);

    const slot = { date: DAY, start: 960 } as const;

    await holdSlot({ salonId: SALON_ID, serviceId: "cut", staffChoice: "kuba", slot });
    expect(await freeFor(EWA)).toEqual([[]]);
  });

  it("makes sense only when everything is taken", async () => {
    expect(await addWait(EWA, WISH)).toBe("Właśnie jest wolne: 16:00, 16:45, 17:30, 18:15.");
    expect(await addWait(EWA, { ...WISH, date: "2027-01-13", part: "morning" })).toContain("nikt");
    expect(await addWait(EWA, { ...WISH, serviceId: "nie-ma" })).toContain("nie da się");
    expect(await addWait(EWA, { ...WISH, staffChoice: "obcy" })).toContain("nie da się");
    expect(await loadMyWaits(EWA)).toEqual([]);
  });

  it("is saved once, even after a double click", async () => {
    await fillEvening();
    await Promise.all([addWait(EWA, WISH), addWait(EWA, WISH)]);

    expect(await loadMyWaits(EWA)).toHaveLength(1);
  });

  it("belongs only to its client", async () => {
    await fillEvening();
    await addWait(EWA, WISH);

    const [{ id }] = await loadMyWaits(EWA);

    expect(await loadMyWaits(JAN)).toEqual([]);
    await removeWait(JAN, id);
    expect(await loadMyWaits(EWA)).toHaveLength(1);
    await removeWait(EWA, id);
    expect(await loadMyWaits(EWA)).toEqual([]);
  });

  it("ends when the client books that service on that day", async () => {
    const [first] = await fillEvening();

    await addWait(EWA, WISH);
    await cancelOwnVisit(JAN, first);

    const hold = await holdSlot({ ...WISH, slot: { date: DAY, start: 960 } });

    if (hold.kind !== "held") throw new Error("Expected the slot to be free");

    await bookVisit(hold.visitId, { name: "Ewa", email: "ewa@example.com", accountId: EWA });
    expect(await loadMyWaits(EWA)).toEqual([]);
  });

  it("shows nothing free in a salon that was hidden", async () => {
    const [first] = await fillEvening();

    await addWait(EWA, WISH);
    await cancelOwnVisit(JAN, first);
    await hideSalon(SALON_ID);

    expect(await freeFor(EWA)).toEqual([[]]);
  });

  it("has a limit for one person", async () => {
    await fillEvening();
    await db.wait.createMany({
      data: Array.from({ length: 10 }, (_, index) => ({
        clientId: EWA,
        serviceId: "cut",
        date: toDate(`2027-02-${10 + index}` as Wish["date"]),
        part: "any" as const,
      })),
    });

    expect(await addWait(EWA, WISH)).toContain("najwyżej na 10");
  });

  it("disappears when the day has passed", async () => {
    await db.wait.create({
      data: { clientId: EWA, serviceId: "cut", date: toDate("2027-01-12"), part: "any" },
    });

    expect(await loadMyWaits(EWA)).toEqual([]);
    await removePastWaits();
    expect(await db.wait.count()).toBe(0);
  });
});

describe("the owner's view of who waits", () => {
  const WEEK = { from: "2027-01-11", before: "2027-01-18" } as const;

  it("counts people and wishes without telling who they are", async () => {
    await fillEvening();
    await Promise.all([addWait(EWA, WISH), addWait(JAN, WISH)]);
    await db.wait.create({
      data: { clientId: EWA, serviceId: "cut", date: toDate(DAY), part: "any" },
    });

    const days = await loadWaitingDays(SALON_ID, WEEK);

    expect(days).toMatchObject([
      {
        date: DAY,
        people: 2,
        demands: [
          { part: "evening", count: 2 },
          { part: "any", staffName: null, count: 1 },
        ],
      },
    ]);
    expect(JSON.stringify(days)).not.toMatch(/ewa|jan@|Lis/i);
  });

  it("stays inside one salon and skips days that have passed", async () => {
    await fillEvening();
    await addWait(EWA, WISH);
    await db.wait.create({
      data: { clientId: EWA, serviceId: "cut", date: toDate("2027-01-12"), part: "any" },
    });

    expect(await loadWaitingDays(SALON_ID, WEEK)).toHaveLength(1);
    expect(await loadWaitingDays("inny-salon", WEEK)).toEqual([]);
  });
});

describe("an email about a freed slot", () => {
  async function waitWithEmails() {
    const visits = await fillEvening();

    await addWait(EWA, WISH);
    process.env.EMAIL_FOLDER = folder;

    return visits;
  }

  it("comes when the owner cancels a visit and leads straight to the slot", async () => {
    const [first] = await waitWithEmails();

    await changeVisits(SALON_ID, DAY, { kind: "cancel", id: first });

    const [html] = await readEmails(1);

    expect(html).toContain("Ewa, zwolniło się okienko");
    expect(html).toContain("dzien=2027-01-14&amp;godzina=16%3A00");
    expect(html).not.toContain("Jan");
  });

  it("comes when a client moves a visit away", async () => {
    const [first] = await waitWithEmails();

    await moveOwnVisit(JAN, { id: first, staffChoice: "kuba", slot: { date: DAY, start: 600 } });
    await vi.waitFor(async () => expect((await db.wait.findFirst())?.told).toEqual([960]), 3000);
  });

  it("comes once for one slot and again for another", async () => {
    const [first, second] = await waitWithEmails();
    const cancel = (id: string) =>
      db.visit.update({ where: { id }, data: { cancelledAt: new Date() } });

    await cancel(first);
    expect(await Promise.all([tellWaiting(SALON_ID), tellWaiting(SALON_ID)])).toHaveLength(2);
    expect(await readdir(folder)).toHaveLength(1);
    expect(await tellWaiting()).toBe(0);

    await cancel(second);
    expect(await tellWaiting()).toBe(1);
  });

  it("does not come when a booking only makes the freed time shorter", async () => {
    const [first, second, third] = await waitWithEmails();

    await db.visit.updateMany({
      where: { id: { in: [first, second, third] } },
      data: { cancelledAt: new Date() },
    });
    expect(await tellWaiting()).toBe(1);

    await holdSlot({ ...WISH, slot: { date: DAY, start: 975 } });
    expect(await freeFor(EWA)).toEqual([[1020, 1050]]);
    expect(await tellWaiting()).toBe(0);
  });

  it("comes again when somebody booked the slot and cancelled too", async () => {
    const [first] = await waitWithEmails();
    const told = async () => (await db.wait.findFirst())?.told;

    await cancelOwnVisit(JAN, first);
    await vi.waitFor(async () => expect(await told()).toEqual([960]), 3000);

    const hold = await holdSlot({ ...WISH, slot: { date: DAY, start: 960 } });

    if (hold.kind !== "held") throw new Error("Expected the slot to be free");

    await bookVisit(hold.visitId, { name: "Jan", email: "jan@example.com", accountId: JAN });
    await vi.waitFor(async () => expect(await told()).toEqual([]), 3000);
    await cancelOwnVisit(JAN, hold.visitId);
    await vi.waitFor(async () => expect(await told()).toEqual([960]), 3000);
    await vi.waitFor(async () => {
      const news = (await readdir(folder)).map((file) =>
        readFile(path.join(folder, file), "utf8"),
      );
      const freed = (await Promise.all(news)).filter((html) => html.includes("Ewa, zwolniło"));

      expect(freed).toHaveLength(2);
    }, 3000);
  });

  it("never goes to an address nobody confirmed or to a shared account", async () => {
    const [first] = await waitWithEmails();

    await db.visit.update({ where: { id: first }, data: { cancelledAt: new Date() } });
    await db.user.update({ where: { id: EWA }, data: { emailVerified: false } });
    expect(await tellWaiting()).toBe(0);

    await db.user.update({ where: { id: EWA }, data: { emailVerified: true, shared: true } });
    expect(await tellWaiting()).toBe(0);
  });
});
