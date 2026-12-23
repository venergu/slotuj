import { cache } from "react";
import { DAY_KINDS, USUAL_OPENING, type OpeningHours, type Shift } from "@/data/salon";
import type { SalonInfo, SalonPlan, Service, TeamMember } from "@/features/salon/plan";
import type { ServiceValues } from "@/features/services/catalog";
import type { Prisma } from "@/generated/prisma/client";
import { toIsoDate } from "@/lib/dates";
import { db } from "./db";

const DAYS_IN_WEEK = 7;

const PLAN_PARTS = {
  team: {
    orderBy: { position: "asc" },
    include: { usualShifts: true, shiftChanges: true, leaves: { where: { status: "approved" } } },
  },
  services: { where: { archivedAt: null }, orderBy: { position: "asc" } },
  opening: true,
} satisfies Prisma.SalonInclude;

type SavedSalon = Prisma.SalonGetPayload<{ include: typeof PLAN_PARTS }>;
type SavedRange = { startMinute: number | null; endMinute: number | null };

export type SalonWithPlan = { salon: SalonInfo; plan: SalonPlan };

function toRange({ startMinute, endMinute }: SavedRange): Shift {
  if (startMinute === null || endMinute === null) return null;

  return { start: startMinute, end: endMinute };
}

type InfoRow = Pick<SavedSalon, keyof SalonInfo>;

export function toSalonInfo({ id, name, category, street, city, about }: InfoRow): SalonInfo {
  return { id, name, category, street, city, about };
}

function toService(row: SavedSalon["services"][number]): Service {
  const { id, name, minutes, price, deposit, pauseAfter, staff, online } = row;

  return { id, name, minutes, price, deposit, pauseAfter, staff, online };
}

function toMember({ id, name, usualShifts, ...row }: SavedSalon["team"][number]): TeamMember {
  const week = Array.from({ length: DAYS_IN_WEEK }, (_, weekday) => {
    const saved = usualShifts.find((shift) => shift.weekday === weekday);

    return saved ? toRange(saved) : null;
  });

  return {
    id,
    name,
    pause: toRange({ startMinute: row.pauseStart, endMinute: row.pauseEnd }),
    week,
  };
}

function toOpening(rows: SavedSalon["opening"]): OpeningHours {
  const opening = { ...USUAL_OPENING };

  for (const kind of DAY_KINDS) {
    const saved = rows.find(({ day }) => day === kind);

    if (saved) opening[kind] = toRange(saved);
  }

  return opening;
}

function toSalonWithPlan(row: SavedSalon): SalonWithPlan {
  return {
    salon: toSalonInfo(row),
    plan: {
      team: row.team.map(toMember),
      services: row.services.map(toService),
      opening: toOpening(row.opening),
      shiftChanges: row.team.flatMap(({ shiftChanges }) =>
        shiftChanges.map((change) => ({
          staffId: change.staffId,
          date: toIsoDate(change.date),
          shift: toRange(change),
        })),
      ),
      daysOff: row.team.flatMap(({ leaves }) =>
        leaves.map(({ staffId, from, to }) => ({
          staffId,
          from: toIsoDate(from),
          to: toIsoDate(to),
        })),
      ),
    },
  };
}

export async function findSalon(id: string): Promise<SalonWithPlan | null> {
  const row = await db.salon.findUnique({ where: { id }, include: PLAN_PARTS });

  return row && toSalonWithPlan(row);
}

export async function loadSalons(): Promise<SalonWithPlan[]> {
  const rows = await db.salon.findMany({ include: PLAN_PARTS, orderBy: { name: "asc" } });

  return rows.map(toSalonWithPlan);
}

export async function loadPlan(salonId: string): Promise<SalonPlan> {
  const found = await findSalon(salonId);

  if (!found) throw new Error("This salon does not exist.");

  return found.plan;
}

export const findSalonInfo = cache(async (id: string): Promise<SalonInfo | null> => {
  const row = await db.salon.findUnique({ where: { id } });

  return row && toSalonInfo(row);
});

export async function addService(salonId: string, values: ServiceValues): Promise<string> {
  const id = crypto.randomUUID();

  await db.service.create({ data: { ...values, id, salonId, staff: [...values.staff] } });

  return id;
}

export async function updateService(
  salonId: string,
  id: string,
  values: ServiceValues,
): Promise<boolean> {
  const { count } = await db.service.updateMany({
    where: { id, salonId, archivedAt: null },
    data: { ...values, staff: [...values.staff] },
  });

  return count === 1;
}

export async function setServiceOnline(
  salonId: string,
  id: string,
  online: boolean,
): Promise<void> {
  await db.service.updateMany({ where: { id, salonId, archivedAt: null }, data: { online } });
}

export async function archiveService(salonId: string, id: string): Promise<void> {
  await db.service.updateMany({
    where: { id, salonId, archivedAt: null },
    data: { archivedAt: new Date() },
  });
}
