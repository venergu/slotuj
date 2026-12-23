import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "./auth";
import { db } from "./db";
import { resetSalon, SALON_ID } from "./test-salon";
import { confirmHold, holdSlot, loadClientVisits } from "./visits";

vi.hoisted(() => {
  process.env.GOOGLE_CLIENT_ID = "id.apps.googleusercontent.com";
  process.env.GOOGLE_CLIENT_SECRET = "wymyslony-sekret";
});

const SITE = "http://localhost:3000";
const BACK = "/logowanie?cel=salon";
const EWA = { sub: "google-1", email: "ewa@example.com", email_verified: true, name: "Ewa Lis" };
const PASSWORD = "dobre-haslo-1";

function post(path: string, body: object) {
  return auth.handler(
    new Request(`${SITE}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: SITE },
      body: JSON.stringify(body),
    }),
  );
}

const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString("base64url");

function answerAsGoogle(profile: object) {
  vi.stubGlobal("fetch", async (input: string | URL | Request) => {
    const url = input instanceof Request ? input.url : String(input);

    if (url !== "https://oauth2.googleapis.com/token") throw new Error(`Unexpected call: ${url}`);

    return Response.json({
      access_token: "jawny-token",
      expires_in: 3600,
      token_type: "Bearer",
      id_token: `${encode({ alg: "RS256" })}.${encode(profile)}.podpis`,
    });
  });
}

async function enter(profile: object, answer = "code=abc") {
  answerAsGoogle(profile);

  const started = await post("/sign-in/social", {
    provider: "google",
    callbackURL: "/konto",
    errorCallbackURL: BACK,
  });
  const { url } = await started.json();
  const google = new URL(url);
  const cookie = started.headers
    .getSetCookie()
    .map((entry) => entry.split(";")[0])
    .join("; ");
  const state = google.searchParams.get("state");
  const response = await auth.handler(
    new Request(`${SITE}/api/auth/callback/google?${answer}&state=${state}`, {
      headers: { cookie },
    }),
  );

  return { google, location: response.headers.get("location") };
}

beforeEach(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.verification.deleteMany();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("signing in with Google", () => {
  it("creates a confirmed client, and finds the same account next time", async () => {
    const { google, location } = await enter(EWA);

    expect(google.origin).toBe("https://accounts.google.com");
    expect(google.searchParams.get("redirect_uri")).toBe(`${SITE}/api/auth/callback/google`);
    expect(location).toBe("/konto");

    await enter(EWA);

    const users = await db.user.findMany({ include: { accounts: true, sessions: true } });

    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({ name: "Ewa Lis", role: "client", emailVerified: true });
    expect(users[0].sessions).toHaveLength(2);
    expect(users[0].accounts).toHaveLength(1);
    expect(users[0].accounts[0].accessToken).toBeTruthy();
    expect(users[0].accounts[0].accessToken).not.toContain("jawny-token");
  });

  it("brings in visits booked before without an account", async () => {
    const hold = await holdSlot({
      salonId: SALON_ID,
      serviceId: "cut",
      staffChoice: "kuba",
      slot: { date: "2027-01-14", start: 870 },
    });

    if (hold.kind !== "held") throw new Error("Expected the slot to be free");

    await confirmHold(hold.visitId, { name: EWA.name, email: EWA.email, accountId: null });
    await enter(EWA);

    const { id } = await db.user.findFirstOrThrow();

    expect(await loadClientVisits(id)).toHaveLength(1);
  });

  it("joins an account with a password only after its address was confirmed", async () => {
    await post("/sign-up/email", { name: "Ktoś", email: EWA.email, password: PASSWORD });

    const { location } = await enter(EWA);

    expect(location).toContain(`${BACK}&error=account_not_linked`);
    expect(await db.account.count()).toBe(1);

    await db.user.updateMany({ data: { emailVerified: true } });

    expect((await enter(EWA)).location).toBe("/konto");
    expect(await db.user.count()).toBe(1);
    expect(await db.account.count()).toBe(2);
  });

  it("goes back to the sign-in page when the person gives up", async () => {
    expect((await enter(EWA, "error=access_denied")).location).toContain("error=access_denied");
    expect(await db.user.count()).toBe(0);
  });

  it.each([
    [{ ...EWA, name: undefined }, "ewa"],
    [{ ...EWA, name: "a".repeat(150) }, "a".repeat(100)],
  ])("copes with unusual names", async (profile, name) => {
    await enter(profile);

    expect((await db.user.findFirstOrThrow()).name).toBe(name);
  });
});
