import { DEMO_SALON_IDS, type DemoSalon } from "@/data/demo-salons";
import { DAY_KINDS } from "@/data/salon";
import { toDate } from "@/lib/dates";
import { db } from "./db";

export async function removeDemoSalons(): Promise<void> {
  const ofDemo = { salonId: { in: DEMO_SALON_IDS } };

  await db.$transaction([
    db.visit.deleteMany({ where: { staff: ofDemo } }),
    db.service.deleteMany({ where: ofDemo }),
    db.staff.deleteMany({ where: ofDemo }),
    db.salon.deleteMany({ where: { id: { in: DEMO_SALON_IDS } } }),
  ]);
}

export async function insertSalon({ info, plan, leaves, visits }: DemoSalon): Promise<void> {
  const salonId = info.id;

  await db.$transaction([
    db.salon.create({ data: { ...info, publishedAt: new Date() } }),
    db.openingDay.createMany({
      data: DAY_KINDS.map((day) => ({
        salonId,
        day,
        startMinute: plan.opening[day]?.start,
        endMinute: plan.opening[day]?.end,
      })),
    }),
    db.staff.createMany({
      data: plan.team.map(({ id, name, pause }) => ({
        id,
        salonId,
        name,
        pauseStart: pause?.start,
        pauseEnd: pause?.end,
      })),
    }),
    db.usualShift.createMany({
      data: plan.team.flatMap(({ id, week }) =>
        week.flatMap((shift, weekday) =>
          shift
            ? [{ staffId: id, weekday, startMinute: shift.start, endMinute: shift.end }]
            : [],
        ),
      ),
    }),
    db.service.createMany({
      data: plan.services.map((service) => ({ ...service, salonId, staff: [...service.staff] })),
    }),
    db.shiftChange.createMany({
      data: plan.shiftChanges.map(({ staffId, date, shift }) => ({
        staffId,
        date: toDate(date),
        startMinute: shift?.start,
        endMinute: shift?.end,
      })),
    }),
    db.leave.createMany({
      data: leaves.map(({ staffId, from, to }) => ({
        staffId,
        from: toDate(from),
        to: toDate(to),
      })),
    }),
    db.visit.createMany({
      data: visits.map((visit) => ({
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
        depositPaid: visit.depositPaid,
      })),
    }),
  ]);
}
