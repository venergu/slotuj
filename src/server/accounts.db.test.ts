import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { auth } from "./auth";
import { db } from "./db";
import { resetSalon, SALON_ID } from "./test-salon";
import { confirmHold, holdSlot, loadClientVisits, loadVisits } from "./visits";

const SITE = "http://localhost:3000";
const EWA = { name: " Ewa Lis ", email: "Ewa@Example.com", password: "dobre-haslo-1" };

function post(path: string, body: object, cookie = "") {
  return auth.handler(
    new Request(`${SITE}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: SITE, cookie },
      body: JSON.stringify(body),
    }),
  );
}

function cookiesFrom(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

function readToken(cookies: string) {
  const token = /session_data=([^;]+)/.exec(cookies)?.[1] ?? "";
  const [head = "", payload = ""] = token.split(".");
  const read = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString());

  return { head: read(head), payload: read(payload) };
}

async function signUp(person = EWA) {
  const response = await post("/sign-up/email", person);
  const { user } = await response.json();

  return { id: String(user.id), cookies: cookiesFrom(response) };
}

beforeEach(async () => {
  await resetSalon();
  await db.user.deleteMany();
});

afterAll(async () => {
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("signing up", () => {
  it("creates a client and never stores the password itself", async () => {
    const { id } = await signUp();
    const user = await db.user.findUniqueOrThrow({ where: { id }, include: { accounts: true } });

    expect(user).toMatchObject({ name: "Ewa Lis", email: "ewa@example.com", role: "client" });
    expect(user.accounts[0]?.password).toBeTruthy();
    expect(JSON.stringify(user)).not.toContain(EWA.password);
  });

  it.each([{ role: "owner" }, { role: "employee", staffId: "kuba" }, { staffId: "kuba" }, { salonId: SALON_ID }, { shared: true }])(
    "does not let anyone take %j",
    async (extra) => {
      await post("/sign-up/email", { ...EWA, ...extra });

      const users = await db.user.findMany({ select: { role: true, staffId: true, salonId: true } });

      expect(users.every(({ role, staffId, salonId }) => role === "client" && !staffId && !salonId)).toBe(true);
    },
  );

  it.each([
    { ...EWA, password: "krotkie" },
    { ...EWA, email: "to-nie-mail" },
    { ...EWA, name: "  " },
    { ...EWA, name: "a".repeat(101) },
  ])("refuses wrong details", async (person) => {
    expect((await post("/sign-up/email", person)).status).toBe(400);
    expect(await db.user.count()).toBe(0);
  });

  it("refuses an email that already has an account", async () => {
    await signUp();

    const again = await post("/sign-up/email", { ...EWA, email: "ewa@example.com" });

    expect(again.status).toBe(422);
    expect(await db.user.count()).toBe(1);
  });
});

describe("the session token", () => {
  it("is a signed JWT that lives for five minutes", async () => {
    const { head, payload } = readToken((await signUp()).cookies);

    expect(head.alg).toBe("HS256");
    expect(payload.exp - payload.iat).toBe(300);
    expect(payload.user.role).toBe("client");
  });

  it("is ignored after someone changes the role inside", async () => {
    const { cookies } = await signUp();
    const token = /session_data=([^;]+)/.exec(cookies)?.[1] ?? "";
    const [head, , signature] = token.split(".");
    const { payload } = readToken(cookies);

    payload.user.role = "owner";

    const forged = [head, Buffer.from(JSON.stringify(payload)).toString("base64url"), signature];
    const headers = new Headers({ cookie: cookies.replace(token, forged.join(".")) });

    expect((await auth.api.getSession({ headers }))?.user.role).toBe("client");
  });

  it("does not outlive signing out when the database is asked", async () => {
    const { cookies } = await signUp();

    await post("/sign-out", {}, cookies);

    const session = await auth.api.getSession({
      headers: new Headers({ cookie: cookies }),
      query: { disableCookieCache: true },
    });

    expect(session).toBeNull();
  });
});

describe("changing the password", () => {
  const change = { currentPassword: EWA.password, newPassword: "nowe-haslo-22" };

  it("signs out other devices", async () => {
    const { cookies } = await signUp();
    const phone = cookiesFrom(await post("/sign-in/email", EWA));

    const changed = await post("/change-password", { ...change, revokeOtherSessions: true }, cookies);

    expect(changed.status).toBe(200);

    const session = await auth.api.getSession({
      headers: new Headers({ cookie: phone }),
      query: { disableCookieCache: true },
    });

    expect(session).toBeNull();
    expect((await post("/sign-in/email", EWA)).status).toBe(401);
  });

  it("needs the current password", async () => {
    const { cookies } = await signUp();
    const wrong = { ...change, currentPassword: "zgaduje-haslo" };

    expect((await post("/change-password", wrong, cookies)).status).toBe(400);
  });

  it("is refused for shared staff accounts", async () => {
    const { id, cookies } = await signUp();

    await db.user.update({ where: { id }, data: { shared: true } });

    expect((await post("/change-password", change, cookies)).status).toBe(403);
  });
});

describe("visits of a client", () => {
  it("shows only the visits booked from that account, even with the same email", async () => {
    const { id } = await signUp();
    const contact = { name: "Ewa Lis", email: "ewa@example.com" };

    for (const [start, accountId] of [[870, id], [960, null]] as const) {
      const hold = await holdSlot({
        salonId: SALON_ID,
        serviceId: "cut",
        staffChoice: "any",
        slot: { date: "2027-01-14", start },
      });

      if (hold.kind !== "held") throw new Error("Expected the slot to be free");

      await confirmHold(hold.visitId, { ...contact, accountId });
    }

    expect(await loadClientVisits(id)).toMatchObject([
      { start: 870, staffName: "Kuba Wrona", salon: { name: "Zakład Brzytwa" } },
    ]);
    expect(await loadVisits({ salonId: SALON_ID })).toHaveLength(2);
  });
});
