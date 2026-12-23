import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { DEMO_ACCOUNTS } from "@/data/demo-accounts";
import { DEMO_VISITS } from "@/data/demo-visits";
import { SERVICES } from "@/data/salon";
import { toDate } from "@/lib/dates";
import type { Role } from "@/lib/roles";
import { db } from "@/server/db";

const ROLES: readonly Role[] = ["owner", "employee"];

async function seedVisits() {
  const data = DEMO_VISITS.map(({ date, staffId, serviceId, start, client, depositPaid }) => ({
    date: toDate(date),
    staffId,
    serviceId,
    startMinute: start,
    endMinute: start + SERVICES[serviceId].minutes,
    clientName: client,
    depositPaid,
  }));

  await db.$transaction([db.visit.deleteMany(), db.visit.createMany({ data })]);
  console.log(`Demo visits saved: ${data.length}`);
}

async function seedAccount(role: Role, password: string) {
  const { email, name, staffId } = DEMO_ACCOUNTS[role];
  const id = `demo-${role}`;
  const user = { name, email, role, staffId, emailVerified: true };
  const credentials = { password: await hashPassword(password) };

  await db.user.upsert({ where: { id }, create: { id, ...user }, update: user });

  await db.account.upsert({
    where: { id },
    create: { id, accountId: id, userId: id, providerId: "credential", ...credentials },
    update: credentials,
  });
}

async function seedAccounts() {
  const password = process.env.DEMO_PASSWORD;

  if (!password) {
    console.log("DEMO_PASSWORD is empty, demo accounts skipped");
    return;
  }

  for (const role of ROLES) await seedAccount(role, password);

  console.log(`Demo accounts saved: ${ROLES.length}`);
}

seedVisits()
  .then(seedAccounts)
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
