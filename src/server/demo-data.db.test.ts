import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as callDemo } from "@/app/api/demo/route";
import { DEMO_SALON_IDS, demoSalons } from "@/data/demo-salons";
import { toDate } from "@/lib/dates";
import { auth } from "./auth";
import { db } from "./db";
import { insertSalon, refreshDemo } from "./demo-data";
import { loadRatings } from "./reviews";
import { resetSalon, SALON_ID } from "./test-salon";
import { loadClientVisits } from "./visits";

const OWN_ID = "wlasny-salon";
const PASSWORD = "haslo-do-demo";
const VISIT_ID = "3f0c7a52-3d1b-4c55-9a51-0d6f0f6f2b11";
const [, , THIRD] = demoSalons("2027-01-13");

async function addOwnSalon(): Promise<number> {
  const plan = {
    ...THIRD.plan,
    team: THIRD.plan.team.map((member) => ({ ...member, id: `own-${member.id}` })),
    services: THIRD.plan.services.map((service) => ({
      ...service,
      id: `own-${service.id}`,
      staff: service.staff.map((id) => `own-${id}`),
    })),
  };
  const visits = THIRD.visits.map((visit) => ({
    ...visit,
    staffId: `own-${visit.staffId}`,
    serviceId: `own-${visit.serviceId}`,
  }));

  await insertSalon({ info: { ...THIRD.info, id: OWN_ID }, plan, leaves: [], visits });

  return visits.length;
}

function call(secret: string) {
  return callDemo(
    new Request("http://localhost:3000/api/demo", {
      headers: { authorization: `Bearer ${secret}` },
    }),
  );
}

beforeEach(async () => {
  await resetSalon();
  await db.user.deleteMany();
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await resetSalon();
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("refreshing the demo", () => {
  it("replaces demo salons and leaves salons opened by people alone", async () => {
    const ownVisits = await addOwnSalon();

    await db.visit.create({
      data: {
        id: VISIT_ID,
        staffId: "kuba",
        date: toDate("2027-01-19"),
        serviceId: "cut",
        serviceName: "Strzyżenie męskie",
        price: 90,
        deposit: 20,
        startMinute: 600,
        endMinute: 645,
      },
    });

    expect(await refreshDemo(PASSWORD)).toBe(DEMO_SALON_IDS.length);

    const salons = await db.salon.findMany({ select: { id: true } });

    expect(salons.map(({ id }) => id).sort()).toEqual([...DEMO_SALON_IDS, OWN_ID].sort());
    expect(await db.visit.count({ where: { id: VISIT_ID } })).toBe(0);
    expect(await db.visit.count({ where: { staff: { salonId: OWN_ID } } })).toBe(ownVisits);
  });

  it("keeps the demo accounts working at their salon", async () => {
    await refreshDemo(PASSWORD);
    await refreshDemo(PASSWORD);

    const accounts = await db.user.findMany({ orderBy: { id: "asc" } });
    const signedIn = await auth.api.signInEmail({
      body: { email: "olga@example.com", password: PASSWORD },
    });

    expect(accounts).toMatchObject([
      { id: "demo-client", role: "client", salonId: null, shared: true },
      { id: "demo-employee", role: "employee", salonId: SALON_ID, staffId: "kuba" },
      { id: "demo-owner", role: "owner", salonId: SALON_ID, staffId: null },
    ]);
    expect(signedIn.user.id).toBe("demo-owner");
  });

  it("gives every demo salon reviews and the demo client visits to rate, move and cancel", async () => {
    await refreshDemo(PASSWORD);

    const ratings = await loadRatings();
    const visits = await loadClientVisits("demo-client");
    const past = visits.filter(({ date }) => date < "2027-01-13");

    expect([...ratings.keys()].sort()).toEqual([...DEMO_SALON_IDS].sort());
    expect([...ratings.values()].every(({ count }) => count >= 6)).toBe(true);
    expect(past.filter(({ review }) => review)).toHaveLength(1);
    expect(past.filter(({ review }) => !review)).toHaveLength(2);
    expect(visits.filter(({ date }) => date > "2027-01-14")).toHaveLength(1);
  });

  it("cuts the shared client off from visits booked at real salons", async () => {
    await refreshDemo(PASSWORD);
    await addOwnSalon();

    const { id } = await db.visit.findFirstOrThrow({ where: { staff: { salonId: OWN_ID } } });

    await db.visit.update({
      where: { id },
      data: { clientId: "demo-client", clientEmail: "wiktor@example.com" },
    });
    await refreshDemo(PASSWORD);
    await auth.api.signInEmail({ body: { email: "wiktor@example.com", password: PASSWORD } });

    expect(await db.visit.findUnique({ where: { id } })).toMatchObject({ clientId: null });
  });

  it("starts from the web only with the right secret and only where demo is on", async () => {
    vi.stubEnv("DEMO_PASSWORD", PASSWORD);
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("")).status).toBe(503);

    vi.stubEnv("CRON_SECRET", "tajne");
    expect((await call("zgaduje")).status).toBe(401);
    expect(await db.salon.count()).toBe(1);

    vi.stubEnv("DEMO_PASSWORD", "");
    expect((await call("tajne")).status).toBe(503);
    expect(await db.salon.count()).toBe(1);

    vi.stubEnv("DEMO_PASSWORD", PASSWORD);
    expect(await (await call("tajne")).json()).toEqual({ salons: DEMO_SALON_IDS.length });
  });
});
