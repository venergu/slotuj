import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { USUAL_OPENING } from "@/data/salon";
import { usualWeek } from "@/features/salon/member-form";
import { currentTeam } from "@/features/salon/plan";
import { changeVisits } from "./calendar";
import { loadCatalogue } from "./catalogue";
import { claimVisits } from "./claim-visits";
import { db } from "./db";
import { openSalon } from "./open-salon";
import {
  addService,
  findPublishedInfo,
  hideSalon,
  loadPlan,
  loadSettings,
  publishSalon,
  setServiceOnline,
} from "./salon";
import { addMember, removeMember, updateMember } from "./team";
import { resetSalon, SALON_ID } from "./test-salon";
import { confirmHold, findAvailability, holdSlot, loadVisits } from "./visits";

const EWA = { id: "ewa", name: "Ewa Lis", email: "ewa@example.com" };
const VALUES = {
  name: "Studio Żółw",
  category: "nails",
  street: "ul. Krótka 2",
  city: "Łódź",
  about: "",
} as const;
const NEW_ID = "studio-zolw";
const DAY = "2027-01-14";
const OLA = { name: "Ola Mak", pause: null, week: usualWeek(USUAL_OPENING) };

async function openAs(user = EWA, takesClients = true) {
  await db.user.create({ data: user });

  return openSalon({ user, values: VALUES, takesClients });
}

async function addManicure() {
  const [owner] = currentTeam(await loadPlan(NEW_ID));
  const id = await addService(NEW_ID, {
    name: "Manicure",
    minutes: 60,
    price: 120,
    deposit: 0,
    pauseAfter: 0,
    staff: [owner.id],
  });

  await setServiceOnline(NEW_ID, id, true);

  return { serviceId: id, staffId: owner.id };
}

async function book(salonId: string, serviceId: string, staffId: string, accountId: string | null) {
  const slot = { date: DAY, start: 600 } as const;
  const hold = await holdSlot({ salonId, serviceId, staffChoice: staffId, slot });

  if (hold.kind !== "held") throw new Error("Expected the slot to be free");

  await confirmHold(hold.visitId, { name: "Jan Bąk", email: "jan@example.com", accountId });

  return hold.visitId;
}

beforeEach(async () => {
  await resetSalon();
  await db.user.deleteMany();
});

afterAll(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("opening a salon", () => {
  it("makes the client an owner of a hidden salon", async () => {
    expect(await openAs()).toBeNull();

    const user = await db.user.findUniqueOrThrow({ where: { id: EWA.id } });
    const { info, published, plan } = await loadSettings(NEW_ID);

    expect(user).toMatchObject({ role: "owner", salonId: NEW_ID, shared: false });
    expect(info).toEqual({ id: NEW_ID, ...VALUES });
    expect(published).toBe(false);
    expect(plan.opening).toEqual(USUAL_OPENING);
    expect(plan.team).toMatchObject([{ name: "Ewa Lis", week: usualWeek(USUAL_OPENING) }]);
  });

  it("can start with an empty team", async () => {
    await openAs(EWA, false);

    expect((await loadPlan(NEW_ID)).team).toEqual([]);
  });

  it("gives every salon its own address", async () => {
    await openAs();
    await openAs({ id: "jan", name: "Jan Bąk", email: "jan@example.com" });

    const ids = (await db.salon.findMany({ where: { name: VALUES.name } })).map(({ id }) => id);

    expect(ids).toHaveLength(2);
    expect(ids).toContain(NEW_ID);
  });

  it("works once, even when clicked twice at the same moment", async () => {
    await db.user.create({ data: EWA });

    const opening = { user: EWA, values: VALUES, takesClients: true };
    const results = await Promise.allSettled([openSalon(opening), openSalon(opening)]);
    const opened = results.filter((result) => result.status === "fulfilled" && result.value === null);

    expect(opened).toHaveLength(1);
    expect(await db.salon.count({ where: { name: VALUES.name } })).toBe(1);
    expect(await openSalon(opening)).toBe("To konto prowadzi już salon.");
  });

  it("is refused on an account with visits", async () => {
    await db.user.create({ data: EWA });
    await book(SALON_ID, "cut", "kuba", EWA.id);

    const refusal = await openSalon({ user: EWA, values: VALUES, takesClients: true });

    expect(refusal).toContain("osobne konto");
    expect((await db.user.findUniqueOrThrow({ where: { id: EWA.id } })).role).toBe("client");
    expect(await db.salon.count()).toBe(1);
  });

  it("stops the account from taking over guest visits", async () => {
    await openAs({ ...EWA, email: "jan@example.com" });

    const id = await book(SALON_ID, "cut", "kuba", null);

    await claimVisits({ id: EWA.id, email: "jan@example.com", emailVerified: true });
    expect((await db.visit.findUniqueOrThrow({ where: { id } })).clientId).toBeNull();
  });
});

describe("a hidden salon", () => {
  it("cannot be seen or booked until it is published", async () => {
    await openAs();

    expect(await publishSalon(NEW_ID)).toContain("Najpierw dodaj usługę");

    const { serviceId, staffId } = await addManicure();

    expect((await loadCatalogue()).map(({ salon }) => salon.id)).toEqual([SALON_ID]);
    expect(await findPublishedInfo(NEW_ID)).toBeNull();
    expect(await findAvailability(NEW_ID)).toBeNull();
    await expect(book(NEW_ID, serviceId, staffId, null)).rejects.toThrow();

    expect(await publishSalon(NEW_ID)).toBeNull();
    expect((await loadCatalogue()).map(({ salon }) => salon.id)).toContain(NEW_ID);
    await book(NEW_ID, serviceId, staffId, null);

    await hideSalon(NEW_ID);
    expect(await findAvailability(NEW_ID)).toBeNull();
    expect(await loadVisits({ salonId: NEW_ID })).toHaveLength(1);
  });
});

describe("the team", () => {
  it("can grow and change its hours", async () => {
    await openAs();
    expect(await addMember(NEW_ID, OLA)).toBeNull();

    const ola = (await loadPlan(NEW_ID)).team[1];
    const week = ola.week.map((shift, day) => (day === 1 ? null : shift));
    const pause = { start: 780, end: 810 };

    expect(await updateMember(NEW_ID, ola.id, { name: "Ola Nowa", pause, week })).toBeNull();
    expect((await loadPlan(NEW_ID)).team[1]).toEqual({ id: ola.id, name: "Ola Nowa", pause, week });
  });

  it("belongs to one salon only", async () => {
    await openAs();

    expect(await updateMember(NEW_ID, "kuba", OLA)).toBe("Tej osoby nie ma w zespole.");
    expect(await removeMember(NEW_ID, "kuba")).toBe("Tej osoby nie ma w zespole.");
    expect(currentTeam(await loadPlan(SALON_ID))).toHaveLength(3);
  });

  it("keeps hours and people that booked visits need", async () => {
    const id = await book(SALON_ID, "cut", "kuba", null);
    const [kuba] = (await loadPlan(SALON_ID)).team;
    const closed = { name: kuba.name, pause: null, week: kuba.week.map(() => null) };
    const blocked = "Jedną wizytę trzeba najpierw przełożyć.";

    expect(await updateMember(SALON_ID, "kuba", closed)).toBe(blocked);
    expect(await removeMember(SALON_ID, "kuba")).toBe(blocked);

    await changeVisits(SALON_ID, DAY, { kind: "cancel", id });
    expect(await removeMember(SALON_ID, "kuba")).toBeNull();
  });

  it("remembers someone who left, but stops offering them", async () => {
    await db.service.updateMany({ where: { id: "shave" }, data: { staff: ["kuba"], online: true } });
    expect(await removeMember(SALON_ID, "kuba")).toBeNull();

    const plan = await loadPlan(SALON_ID);
    const offer = (await findAvailability(SALON_ID))?.offer;

    expect(plan.team).toHaveLength(3);
    expect(plan.team[0].leftOn).toBe("2027-01-13");
    expect(plan.services.every(({ staff }) => !staff.includes("kuba"))).toBe(true);
    expect(plan.services.find(({ id }) => id === "shave")?.online).toBe(false);
    expect(plan.services.find(({ id }) => id === "cut")?.online).toBe(true);
    expect(offer?.team.map(({ id }) => id)).toEqual(["marta", "igor"]);
    expect(await removeMember(SALON_ID, "kuba")).toBe("Tej osoby nie ma w zespole.");
  });

  it("keeps people who sign in to an employee account", async () => {
    await db.user.create({
      data: { ...EWA, role: "employee", salonId: SALON_ID, staffId: "kuba" },
    });

    expect(await removeMember(SALON_ID, "kuba")).toContain("musi zostać w zespole");
  });
});
