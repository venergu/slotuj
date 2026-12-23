import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { DEMO_ACCOUNTS } from "@/data/demo-accounts";
import { DEMO_SALONS } from "@/data/demo-salons";
import type { StaffRole } from "@/lib/roles";
import { db } from "@/server/db";
import { insertSalon, removeSalons } from "@/server/demo-data";

const ROLES: readonly StaffRole[] = ["owner", "employee"];

async function seedSalons() {
  await removeSalons();

  for (const salon of DEMO_SALONS) await insertSalon(salon);

  console.log(`Demo salons saved: ${DEMO_SALONS.length}`);
}

async function seedAccount(role: StaffRole, password: string) {
  const { email, name, salonId, staffId } = DEMO_ACCOUNTS[role];
  const id = `demo-${role}`;
  const user = { name, email, role, salonId, staffId, emailVerified: true, shared: true };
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

seedSalons()
  .then(seedAccounts)
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
