import { cache } from "react";
import { DAY_KINDS, USUAL_OPENING, type OpeningHours, type Shift } from "@/data/salon";
import type { SalonInfo, SalonPlan, Service, TeamMember } from "@/features/salon/plan";
import type { SalonValues } from "@/features/salon/salon-form";
import { findPublishProblem, type SalonSettings } from "@/features/salon/settings";
import type { ServiceValues } from "@/features/services/catalog";
import type { Prisma } from "@/generated/prisma/client";
import { toIsoDate } from "@/lib/dates";
import { db, type Source } from "./db";
import { loadAccess } from "./invitations";

const DAYS_IN_WEEK = 7;
const PUBLISHED = { publishedAt: { not: null } } satisfies Prisma.SalonWhereInput;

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

export type SalonWithPlan = {
  salon: SalonInfo;
  plan: SalonPlan;
  published: boolean;
};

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
    leftOn: row.leftOn ? toIsoDate(row.leftOn) : undefined,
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
    published: row.publishedAt !== null,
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

export async function findSalon(id: string, source: Source = db): Promise<SalonWithPlan | null> {
  const row = await source.salon.findUnique({ where: { id }, include: PLAN_PARTS });

  return row && toSalonWithPlan(row);
}

export async function loadPublishedSalons(): Promise<SalonWithPlan[]> {
  const rows = await db.salon.findMany({
    where: PUBLISHED,
    include: PLAN_PARTS,
    orderBy: { name: "asc" },
  });

  return rows.map(toSalonWithPlan);
}

export async function loadSalon(id: string, source: Source = db): Promise<SalonWithPlan> {
  const found = await findSalon(id, source);

  if (!found) throw new Error("This salon does not exist.");

  return found;
}

export async function loadPlan(salonId: string, source: Source = db): Promise<SalonPlan> {
  return (await loadSalon(salonId, source)).plan;
}

export async function listPublishedIds(): Promise<string[]> {
  const rows = await db.salon.findMany({
    where: PUBLISHED,
    select: { id: true },
    orderBy: { id: "asc" },
  });

  return rows.map(({ id }) => id);
}

export const findPublishedInfo = cache(async (id: string): Promise<SalonInfo | null> => {
  const row = await db.salon.findUnique({ where: { id, ...PUBLISHED } });

  return row && toSalonInfo(row);
});

export const findSalonName = cache(async (id: string): Promise<string | null> => {
  const row = await db.salon.findUnique({ where: { id }, select: { name: true } });

  return row && row.name;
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

export async function loadSettings(salonId: string): Promise<SalonSettings> {
  const [{ salon, published, plan }, access] = await Promise.all([
    loadSalon(salonId),
    loadAccess(salonId),
  ]);

  return { info: salon, published, plan, access };
}

export async function updateSalon(salonId: string, values: SalonValues): Promise<void> {
  await db.salon.update({ where: { id: salonId }, data: values });
}

export async function publishSalon(salonId: string): Promise<string | null> {
  const problem = findPublishProblem(await loadPlan(salonId));

  if (problem) return problem;

  await db.salon.update({ where: { id: salonId }, data: { publishedAt: new Date() } });

  return null;
}

export async function hideSalon(salonId: string): Promise<void> {
  await db.salon.update({ where: { id: salonId }, data: { publishedAt: null } });
}
