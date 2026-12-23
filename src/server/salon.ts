import type { ServiceValues } from "@/features/services/catalog";
import { DAY_KINDS, USUAL_OPENING, type OpeningHours, type Shift } from "@/data/salon";
import type { SalonPlan, Service } from "@/features/salon/plan";
import { toIsoDate } from "@/lib/dates";
import { db } from "./db";

type SavedRange = { startMinute: number | null; endMinute: number | null };

function toRange({ startMinute, endMinute }: SavedRange): Shift {
  if (startMinute === null || endMinute === null) return null;

  return { start: startMinute, end: endMinute };
}

export async function loadServices(): Promise<Service[]> {
  const rows = await db.service.findMany({
    where: { archivedAt: null },
    orderBy: { position: "asc" },
  });

  return rows.map(({ id, name, minutes, price, deposit, pauseAfter, staff, online }) => ({
    id,
    name,
    minutes,
    price,
    deposit,
    pauseAfter,
    staff,
    online,
  }));
}

async function loadOpening(): Promise<OpeningHours> {
  const rows = await db.openingDay.findMany();
  const opening = { ...USUAL_OPENING };

  for (const kind of DAY_KINDS) {
    const saved = rows.find(({ day }) => day === kind);

    if (saved) opening[kind] = toRange(saved);
  }

  return opening;
}

export async function loadPlan(): Promise<SalonPlan> {
  const [services, opening, shiftChanges, leaves] = await Promise.all([
    loadServices(),
    loadOpening(),
    db.shiftChange.findMany(),
    db.leave.findMany({ where: { status: "approved" } }),
  ]);

  return {
    services,
    opening,
    shiftChanges: shiftChanges.map((row) => ({
      staffId: row.staffId,
      date: toIsoDate(row.date),
      shift: toRange(row),
    })),
    daysOff: leaves.map(({ staffId, from, to }) => ({
      staffId,
      from: toIsoDate(from),
      to: toIsoDate(to),
    })),
  };
}

export async function addService(values: ServiceValues): Promise<string> {
  const id = crypto.randomUUID();

  await db.service.create({ data: { ...values, id, staff: [...values.staff] } });

  return id;
}

export async function updateService(id: string, values: ServiceValues): Promise<boolean> {
  const { count } = await db.service.updateMany({
    where: { id, archivedAt: null },
    data: { ...values, staff: [...values.staff] },
  });

  return count === 1;
}

export async function setServiceOnline(id: string, online: boolean): Promise<void> {
  await db.service.updateMany({ where: { id, archivedAt: null }, data: { online } });
}

export async function archiveService(id: string): Promise<void> {
  await db.service.updateMany({
    where: { id, archivedAt: null },
    data: { archivedAt: new Date() },
  });
}
