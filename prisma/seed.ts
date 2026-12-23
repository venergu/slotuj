import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { DEMO_ACCOUNTS } from "@/data/demo-accounts";
import { DEMO_LEAVES, DEMO_SERVICES } from "@/data/demo-plan";
import { DEMO_VISITS } from "@/data/demo-visits";
import { toDate } from "@/lib/dates";
import type { StaffRole } from "@/lib/roles";
import { db } from "@/server/db";

const ROLES: readonly StaffRole[] = ["owner", "employee"];

async function seedSalon() {
  const services = DEMO_SERVICES.map((service, index) => ({
    ...service,
    staff: [...service.staff],
    position: index + 1,
  }));
  const leaves = DEMO_LEAVES.map(({ staffId, from, to }) => ({
    staffId,
    from: toDate(from),
    to: toDate(to),
  }));
  const visits = DEMO_VISITS.map((visit) => ({
    date: toDate(visit.date),
    staffId: visit.staffId,
    serviceId: visit.serviceId,
    serviceName: visit.serviceName,
    price: visit.price,
    deposit: visit.deposit,
    startMinute: visit.start,
    endMinute: visit.end,
    clientName: visit.client,
    depositPaid: visit.depositPaid,
  }));

  await db.$transaction([
    db.visit.deleteMany(),
    db.service.deleteMany(),
    db.shiftChange.deleteMany(),
    db.openingDay.deleteMany(),
    db.leave.deleteMany(),
    db.service.createMany({ data: services }),
    db.leave.createMany({ data: leaves }),
    db.visit.createMany({ data: visits }),
    db.$executeRaw`SELECT setval(pg_get_serial_sequence('services', 'position'), ${services.length})`,
  ]);
  console.log(`Demo salon saved: ${services.length} services, ${visits.length} visits`);
}

async function seedAccount(role: StaffRole, password: string) {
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

seedSalon()
  .then(seedAccounts)
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
