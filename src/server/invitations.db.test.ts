import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "./db";
import {
  acceptInvitation,
  findInvitation,
  inviteMember,
  revokeAccess,
  withdrawInvitation,
} from "./invitations";
import { loadSettings } from "./salon";
import { removeMember } from "./team";
import { addNeighbour, NEIGHBOUR_ID, resetSalon, SALON_ID } from "./test-salon";
import { confirmHold, holdSlot } from "./visits";

const EWA = { id: "ewa", name: "Ewa Lis", email: "ewa@example.com" };
const JAN = { id: "jan", name: "Jan Bąk", email: "jan@example.com" };
const EXPIRED = "Ten link już nie działa. Poproś w salonie o nowy.";

async function invite(staffId = "kuba"): Promise<string> {
  const { link } = await inviteMember(SALON_ID, staffId);

  return link?.split("/zaproszenie/")[1] ?? "";
}

const findUser = (id: string) => db.user.findUniqueOrThrow({ where: { id } });

beforeEach(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.user.createMany({ data: [EWA, JAN] });
});

afterAll(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("an invitation", () => {
  it("turns a client into an employee of that salon, once", async () => {
    const token = await invite();

    expect((await loadSettings(SALON_ID)).access).toEqual({ kuba: { kind: "invited" } });
    expect(await findInvitation(token)).toEqual({
      staffName: "Kuba Wrona",
      salonName: "Zakład Brzytwa",
    });
    expect(await acceptInvitation(EWA.id, token)).toBeNull();
    expect(await findUser(EWA.id)).toMatchObject({
      role: "employee",
      salonId: SALON_ID,
      staffId: "kuba",
    });
    expect((await loadSettings(SALON_ID)).access).toEqual({
      kuba: { kind: "account", email: EWA.email },
    });

    expect(await findInvitation(token)).toBeNull();
    expect(await acceptInvitation(JAN.id, token)).toBe(EXPIRED);
    expect((await inviteMember(SALON_ID, "kuba")).problem).toContain("ma już konto");
  });

  it("lets in one person when two accept at the same moment", async () => {
    const token = await invite();
    const results = await Promise.all([EWA, JAN].map(({ id }) => acceptInvitation(id, token)));

    expect(results.toSorted()).toEqual([EXPIRED, null].toSorted());
    expect(await db.user.count({ where: { staffId: "kuba" } })).toBe(1);
  });

  it("is not stored in a readable form", async () => {
    const token = await invite();

    expect(JSON.stringify(await db.invitation.findMany())).not.toContain(token);
  });

  it("stops working when it is old, replaced or withdrawn", async () => {
    const first = await invite();
    const second = await invite();

    expect(await acceptInvitation(EWA.id, first)).toBe(EXPIRED);

    await withdrawInvitation(SALON_ID, "kuba");
    expect(await acceptInvitation(EWA.id, second)).toBe(EXPIRED);

    const third = await invite();

    await db.invitation.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await findInvitation(third)).toBeNull();
    expect(await acceptInvitation(EWA.id, third)).toBe(EXPIRED);
    expect((await findUser(EWA.id)).role).toBe("client");
  });

  it("stops working when the person leaves the team", async () => {
    const token = await invite();

    expect(await removeMember(SALON_ID, "kuba")).toBeNull();
    expect(await findInvitation(token)).toBeNull();
    expect(await acceptInvitation(EWA.id, token)).toBe(EXPIRED);
    expect((await inviteMember(SALON_ID, "kuba")).problem).toContain("nie ma w zespole");
  });

  it("never leaves an account of someone removed at the same moment", async () => {
    const token = await invite();

    await Promise.all([acceptInvitation(EWA.id, token), removeMember(SALON_ID, "kuba")]);

    const { leftOn } = await db.staff.findUniqueOrThrow({ where: { id: "kuba" } });
    const { role } = await findUser(EWA.id);

    expect(role === "employee").toBe(leftOn === null);
  });

  it.each(["", "zgaduje", "a".repeat(43), null, { not: "" }])("cannot be guessed: %j", async (token) => {
    await invite();

    expect(await findInvitation(token)).toBeNull();
    expect(await acceptInvitation(EWA.id, token)).toBe(EXPIRED);
  });

  it("is refused for owners and accounts with visits, and stays valid", async () => {
    const token = await invite();
    const hold = await holdSlot({
      salonId: SALON_ID,
      serviceId: "cut",
      staffChoice: "kuba",
      slot: { date: "2027-01-14", start: 870 },
    });

    if (hold.kind !== "held") throw new Error("Expected the slot to be free");

    await confirmHold(hold.visitId, { name: EWA.name, email: EWA.email, accountId: EWA.id });
    await db.user.update({ where: { id: JAN.id }, data: { role: "owner", salonId: SALON_ID } });

    expect(await acceptInvitation(EWA.id, token)).toContain("osobne konto");
    expect(await acceptInvitation(JAN.id, token)).toContain("należy już do salonu");
    expect((await findUser(JAN.id)).role).toBe("owner");
    expect(await findInvitation(token)).not.toBeNull();
  });
});

describe("taking access away", () => {
  it("signs the person out, and then they can leave the team", async () => {
    await acceptInvitation(EWA.id, await invite());
    await db.session.create({
      data: { id: "s", token: "t", userId: EWA.id, expiresAt: new Date(Date.now() + 60_000) },
    });

    expect(await removeMember(SALON_ID, "kuba")).toContain("odbierz jej dostęp");
    expect(await revokeAccess(SALON_ID, "kuba")).toBeNull();
    expect(await findUser(EWA.id)).toMatchObject({ role: "client", salonId: null, staffId: null });
    expect(await db.session.count()).toBe(0);
    expect(await removeMember(SALON_ID, "kuba")).toBeNull();
  });

  it("does not touch shared demo accounts", async () => {
    await db.user.update({
      where: { id: EWA.id },
      data: { role: "employee", salonId: SALON_ID, staffId: "kuba", shared: true },
    });

    expect(await revokeAccess(SALON_ID, "kuba")).toContain("nie ma konta");
    expect((await findUser(EWA.id)).role).toBe("employee");
  });
});

describe("another salon", () => {
  it("cannot invite, withdraw or take access", async () => {
    await addNeighbour();

    const token = await invite();

    expect((await inviteMember(NEIGHBOUR_ID, "kuba")).problem).toContain("nie ma w zespole");
    await withdrawInvitation(NEIGHBOUR_ID, "kuba");
    expect(await acceptInvitation(EWA.id, token)).toBeNull();
    expect(await revokeAccess(NEIGHBOUR_ID, "kuba")).toContain("nie ma konta");
    expect((await loadSettings(NEIGHBOUR_ID)).access).toEqual({});
    expect((await findUser(EWA.id)).role).toBe("employee");
  });
});
