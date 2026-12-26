import { hashPassword } from "better-auth/crypto";
import { BRZYTWA } from "@/data/brzytwa";
import { DEMO_ACCOUNTS } from "@/data/demo-accounts";
import { DEMO_SALON_IDS, demoSalons, type DemoSalon } from "@/data/demo-salons";
import { DAY_KINDS } from "@/data/salon";
import { clock } from "@/lib/clock";
import { toDate } from "@/lib/dates";
import type { Role } from "@/lib/roles";
import { firstFree, firstFull } from "@/features/waitlist/wait";
import { db, type Source } from "./db";
import { findAvailability } from "./visits";

const ROLES: readonly Role[] = ["owner", "employee", "client"];
const LONGEST_REFRESH = 120_000;

async function removeDemoSalons(source: Source): Promise<void> {
  const ofDemo = { salonId: { in: DEMO_SALON_IDS } };

  await source.visit.deleteMany({ where: { staff: ofDemo } });
  await source.service.deleteMany({ where: ofDemo });
  await source.staff.deleteMany({ where: ofDemo });
  await source.salon.deleteMany({ where: { id: { in: DEMO_SALON_IDS } } });
}

export async function insertSalon(
  { info, plan, leaves, visits }: DemoSalon,
  source: Source = db,
): Promise<void> {
  const salonId = info.id;

  await source.salon.create({ data: { ...info, publishedAt: new Date() } });
  await source.openingDay.createMany({
    data: DAY_KINDS.map((day) => ({
      salonId,
      day,
      startMinute: plan.opening[day]?.start,
      endMinute: plan.opening[day]?.end,
    })),
  });
  await source.staff.createMany({
    data: plan.team.map(({ id, name, pause }) => ({
      id,
      salonId,
      name,
      pauseStart: pause?.start,
      pauseEnd: pause?.end,
    })),
  });
  await source.usualShift.createMany({
    data: plan.team.flatMap(({ id, week }) =>
      week.flatMap((shift, weekday) =>
        shift
          ? [{ staffId: id, weekday, startMinute: shift.start, endMinute: shift.end }]
          : [],
      ),
    ),
  });
  await source.service.createMany({
    data: plan.services.map((service) => ({ ...service, salonId, staff: [...service.staff] })),
  });
  await source.shiftChange.createMany({
    data: plan.shiftChanges.map(({ staffId, date, shift }) => ({
      staffId,
      date: toDate(date),
      startMinute: shift?.start,
      endMinute: shift?.end,
    })),
  });
  await source.leave.createMany({
    data: leaves.map(({ staffId, from, to }) => ({
      staffId,
      from: toDate(from),
      to: toDate(to),
    })),
  });
  const saved = visits.map((visit) => ({ ...visit, id: crypto.randomUUID() }));

  await source.visit.createMany({
    data: saved.map((visit) => ({
      id: visit.id,
      date: toDate(visit.date),
      staffId: visit.staffId,
      serviceId: visit.serviceId,
      serviceName: visit.serviceName,
      price: visit.price,
      deposit: visit.deposit,
      pauseAfter: visit.pauseAfter,
      startMinute: visit.start,
      endMinute: visit.end,
      clientName: visit.client,
      clientEmail: visit.email,
      depositPaid: visit.depositPaid,
    })),
  });
  await source.review.createMany({
    data: saved.flatMap(({ id, review }) => (review ? [{ visitId: id, salonId, ...review }] : [])),
  });
}

async function saveAccount(source: Source, role: Role, password: string): Promise<void> {
  const { email, name, salonId, staffId } = DEMO_ACCOUNTS[role];
  const id = `demo-${role}`;
  const user = { name, email, role, salonId, staffId, emailVerified: true, shared: true };

  await source.user.upsert({ where: { id }, create: { id, ...user }, update: user });
  await source.account.upsert({
    where: { id },
    create: { id, accountId: id, userId: id, providerId: "credential", password },
    update: { password },
  });
}

async function linkClientVisits(source: Source): Promise<void> {
  const ofDemo = { salonId: { in: DEMO_SALON_IDS } };
  const clientId = "demo-client";

  await source.visit.updateMany({ where: { clientId }, data: { clientId: null } });
  await source.visit.updateMany({
    where: { clientEmail: DEMO_ACCOUNTS.client.email, staff: ofDemo },
    data: { clientId },
  });
}

async function addDemoWaits(source: Source): Promise<void> {
  const places = [
    { salonId: "spokojne-dlonie", staffChoice: "any", find: firstFree },
    { salonId: BRZYTWA.id, staffChoice: "kuba", find: firstFull },
  ];

  for (const { salonId, staffChoice, find } of places) {
    const availability = await findAvailability(salonId, { source });
    const [service] = availability?.offer.services ?? [];
    const found = availability && service && find({ ...availability, service, staffChoice });

    if (!found) continue;

    await source.wait.create({
      data: {
        clientId: "demo-client",
        serviceId: service.id,
        staffId: staffChoice === "any" ? null : staffChoice,
        date: toDate(found.date),
        part: found.part,
      },
    });
  }
}

export async function refreshDemo(password: string | undefined): Promise<number> {
  const salons = demoSalons(clock().date);
  const hashed = password ? await hashPassword(password) : null;

  await db.$transaction(
    async (transaction) => {
      await removeDemoSalons(transaction);

      for (const salon of salons) await insertSalon(salon, transaction);

      if (!hashed) return;

      for (const role of ROLES) await saveAccount(transaction, role, hashed);

      await linkClientVisits(transaction);
      await addDemoWaits(transaction);
    },
    { timeout: LONGEST_REFRESH },
  );

  return salons.length;
}
