import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getCalendar } from "@/app/api/visits/[visit]/calendar/route";
import { auth } from "./auth";
import { changeVisits } from "./calendar";
import { cancelOwnVisit, moveOwnVisit } from "./client-visits";
import { db } from "./db";
import { GET as callReminders } from "@/app/api/reminders/route";
import { confirmWithoutCard } from "./payments";
import { sendReminders } from "./reminders";
import { NEIGHBOUR_ID, resetSalon, SALON_ID } from "./test-salon";
import { sendCurrentTerm } from "./visit-emails";
import { holdSlot, loadClientVisits, loadVisits } from "./visits";

vi.hoisted(() => {
  process.env.STRIPE_SECRET_KEY = "";
  process.env.STRIPE_PUBLISHABLE_KEY = "";
});

const SITE = "http://localhost:3000";
const DAY = "2027-01-14";
const EWA = { name: "Ewa Lis", email: "ewa@example.com", password: "dobre-haslo-1" };

let folder = "";

async function readEmails(count: number): Promise<string[]> {
  await vi.waitFor(async () => expect(await readdir(folder)).toHaveLength(count), 3000);

  const files = (await readdir(folder)).sort();

  return Promise.all(files.map((file) => readFile(path.join(folder, file), "utf8")));
}

async function expectNoMore(count: number) {
  await new Promise((resolve) => setTimeout(resolve, 150));
  expect(await readdir(folder)).toHaveLength(count);
}

function post(route: string, body: object) {
  return auth.handler(
    new Request(`${SITE}/api/auth${route}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: SITE },
      body: JSON.stringify(body),
    }),
  );
}

async function signUp(person = EWA): Promise<string> {
  const { user } = await (await post("/sign-up/email", person)).json();

  return user.id;
}

async function openLink(html: string): Promise<Response> {
  const link = /href="([^"]*verify-email[^"]*)"/.exec(html)?.[1].replaceAll("&amp;", "&") ?? "";

  return auth.handler(new Request(link));
}

async function book(accountId: string | null = null, email = "Ewa@Example.com", start = 870) {
  const hold = await holdSlot({
    salonId: SALON_ID,
    serviceId: "cut",
    staffChoice: "kuba",
    slot: { date: DAY, start },
  });

  if (hold.kind !== "held") throw new Error("Expected the slot to be free");

  await confirmWithoutCard(hold.visitId, { name: "Ewa Lis", email, accountId });

  return hold.visitId;
}

beforeEach(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.verification.deleteMany();
  if (folder) await rm(folder, { recursive: true, force: true });
  folder = await mkdtemp(path.join(tmpdir(), "okienko-"));
  process.env.EMAIL_FOLDER = folder;
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterAll(async () => {
  await rm(folder, { recursive: true, force: true });
  await resetSalon();
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("emails about a visit", () => {
  it("confirm a booking once, with a working calendar link", async () => {
    const id = await book();
    const [email] = await readEmails(1);

    expect(email).toContain("<title>Potwierdzenie: Czwartek 14 stycznia, 14:30</title>");
    expect(email).toContain("Ewa, okienko jest Twoje");
    expect(email).toContain("20 zł, zapłacona");
    expect(email).toContain("załóż konto na ten adres");
    expect(email).toContain(`${SITE}/api/visits/${id}/calendar`);

    const context = { params: Promise.resolve({ visit: id }) };
    const file = await (await getCalendar(new Request(SITE), context)).text();

    expect(file).toContain("DTSTART:20270114T133000Z");
    expect(file).not.toMatch(/Ewa|example/);

    await confirmWithoutCard(id, { name: "Ewa Lis", email: EWA.email, accountId: null });
    await expectNoMore(1);
  });

  it("tell the client about a new time and a cancelled visit", async () => {
    const clientId = await signUp();
    const id = await book(clientId);

    await readEmails(2);
    await moveOwnVisit(clientId, {
      id,
      staffChoice: "kuba",
      slot: { date: "2027-01-18", start: 600 },
    });

    const moved = (await readEmails(3))[2];

    expect(moved).toContain("Nowy termin: Poniedziałek 18 stycznia, 10:00");
    await cancelOwnVisit(clientId, id);

    const cancelled = (await readEmails(4))[3];

    expect(cancelled).toContain("wizyta jest odwołana");
    expect(cancelled).toContain("Zaliczka 20 zł wraca na kartę");

    const context = { params: Promise.resolve({ visit: id }) };

    expect((await getCalendar(new Request(SITE), context)).status).toBe(404);
  });

  it("say when the salon cancels, and when it brings the visit back", async () => {
    const id = await book();
    const [visit] = await loadVisits({ salonId: SALON_ID });

    await changeVisits(SALON_ID, DAY, { kind: "cancel", id });
    expect((await readEmails(2))[1]).toContain("salon odwołał Twoją wizytę");

    await changeVisits(SALON_ID, DAY, { kind: "add", visit });
    expect((await readEmails(3))[2]).toContain("okienko jest Twoje");
  });

  it("go out after a move by the salon only when the owner asks", async () => {
    const id = await book();

    await changeVisits(SALON_ID, DAY, { kind: "move", id, staffId: "kuba", start: 900 });
    await expectNoMore(1);

    expect(await sendCurrentTerm(NEIGHBOUR_ID, id)).toBe(false);
    expect(await sendCurrentTerm(SALON_ID, id)).toBe(true);
    expect((await readEmails(2))[1]).toContain("Nowy termin: Czwartek 14 stycznia, 15:00");
  });
});

describe("reminders", () => {
  it("go out once, only for tomorrow, even when two runs overlap", async () => {
    await book();
    const later = await book(null, "jan@example.com", 960);

    await db.visit.update({ where: { id: later }, data: { date: new Date("2027-01-15") } });
    await readEmails(2);

    const sent = await Promise.all([sendReminders(), sendReminders()]);

    expect(sent.toSorted()).toEqual([0, 1]);
    const reminder = (await readEmails(3))[2];

    expect(reminder).toContain("<title>Jutro wizyta: Czwartek 14 stycznia, 14:30</title>");
    expect(reminder).toContain("do zobaczenia jutro");
    expect(await sendReminders()).toBe(0);
  });

  it("skip cancelled visits, and come back after a move", async () => {
    const clientId = await signUp();
    const id = await book(clientId);

    await db.visit.update({ where: { id }, data: { remindedAt: new Date() } });
    await moveOwnVisit(clientId, { id, staffChoice: "kuba", slot: { date: DAY, start: 960 } });
    expect(await sendReminders()).toBe(1);

    const other = await book(null, "jan@example.com", 870);

    await cancelOwnVisit(clientId, id);
    await changeVisits(SALON_ID, DAY, { kind: "cancel", id: other });
    expect(await sendReminders()).toBe(0);
  });

  it("are tried again when sending failed", async () => {
    await book();
    await readEmails(1);
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.EMAIL_FOLDER = path.join("package.json", "nowhere");

    expect(await sendReminders()).toBe(0);

    process.env.EMAIL_FOLDER = folder;
    expect(await sendReminders()).toBe(1);
  });

  it("start from the web only with the right secret", async () => {
    const call = (authorization: string) =>
      callReminders(new Request(`${SITE}/api/reminders`, { headers: { authorization } }));

    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(503);

    vi.stubEnv("CRON_SECRET", "tajne");
    expect((await call("Bearer zgaduje")).status).toBe(401);
    expect(await (await call("Bearer tajne")).json()).toEqual({ sent: 0 });
    vi.unstubAllEnvs();
  });
});

describe("confirming an address", () => {
  it("brings in visits booked before without an account", async () => {
    await book();
    await book(null, "obca@example.com", 960);

    const clientId = await signUp();

    expect(await loadClientVisits(clientId)).toEqual([]);

    const check = (await readEmails(3)).find((html) => html.includes("verify-email")) ?? "";
    const response = await openLink(check);

    expect(response.headers.get("location")).toBe("/konto");
    expect(await loadClientVisits(clientId)).toHaveLength(1);
  });

  it("does not accept a changed link", async () => {
    const clientId = await signUp();
    const [email] = await readEmails(1);
    const response = await openLink(email.replace("token=", "token=x"));

    expect(response.headers.get("location")).toContain("error=");
    expect((await db.user.findUniqueOrThrow({ where: { id: clientId } })).emailVerified).toBe(false);
  });
});

describe("a forgotten password", () => {
  it("can be changed once with the link, and signs out every device", async () => {
    const id = await signUp();

    await readEmails(1);
    await post("/request-password-reset", { email: EWA.email });

    const token = /haslo\/nowe\?token=([^"]+)/.exec((await readEmails(2))[1])?.[1];
    const change = { newPassword: "zupelnie-nowe-2", token };

    expect((await post("/reset-password", change)).status).toBe(200);
    expect(await db.session.count({ where: { userId: id } })).toBe(0);
    expect((await post("/reset-password", change)).status).toBe(400);
    expect((await post("/sign-in/email", EWA)).status).toBe(401);
    expect((await post("/sign-in/email", { ...EWA, password: change.newPassword })).status).toBe(200);
  });

  it("answers the same for unknown addresses and sends nothing", async () => {
    await signUp();
    await readEmails(1);

    const known = await post("/request-password-reset", { email: EWA.email });
    const unknown = await post("/request-password-reset", { email: "nikt@example.com" });

    expect(await unknown.text()).toBe(await known.text());
    await readEmails(2);
    await expectNoMore(2);
  });

  it("cannot be used for shared staff accounts", async () => {
    const id = await signUp();

    await readEmails(1);
    await db.user.update({ where: { id }, data: { shared: true } });
    await post("/request-password-reset", { email: EWA.email });
    await expectNoMore(1);
  });
});
