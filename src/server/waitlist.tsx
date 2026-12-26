import { after } from "next/server";
import { EmailDocument } from "@/emails/parts";
import { FreeSlotEmail } from "@/emails/free-slot-email";
import type { Availability } from "@/features/booking/availability";
import { describeSlot } from "@/features/booking/reservation-text";
import { outlook, slotPath, type MyWait, type Wish } from "@/features/waitlist/wait";
import { groupWaits, type WaitingDay } from "@/features/waitlist/waiting-day";
import type { Prisma } from "@/generated/prisma/client";
import { clock } from "@/lib/clock";
import { toDate, toIsoDate, type IsoDate } from "@/lib/dates";
import { formatTime } from "@/lib/time";
import { siteUrl } from "@/lib/site";
import { db } from "./db";
import { canSendEmails, sendEmail } from "./email";
import { toSalonInfo } from "./salon";
import { findAvailability } from "./visits";

const MOST_WAITS = 10;
const GONE = "Tej usługi nie da się już tu zarezerwować.";
const CLOSED = "O tej porze nikt tu nie przyjmuje.";
const TOO_MANY = `Możesz czekać najwyżej na ${MOST_WAITS} okienek. Usuń któreś w Moich wizytach.`;

const DETAILS = { service: { include: { salon: true } }, staff: true } as const;

type WaitRow = Prisma.WaitGetPayload<{ include: typeof DETAILS }>;

export async function addWait(
  clientId: string,
  { salonId, serviceId, staffChoice, date, part }: Wish,
): Promise<string | null> {
  const availability = await findAvailability(salonId);
  const service = availability?.offer.services.find(({ id }) => id === serviceId);

  if (!availability || !service) return GONE;
  if (staffChoice !== "any" && !service.staff.includes(staffChoice)) return GONE;

  const now = outlook({ ...availability, service, staffChoice }, { date, part });

  if (now.kind === "closed") return CLOSED;
  if (now.kind === "free") return `Właśnie jest wolne: ${now.starts.map(formatTime).join(", ")}.`;

  const place = { clientId, serviceId, date: toDate(date), part };
  const others = { clientId, date: { gte: toDate(clock().date) }, NOT: place };

  if ((await db.wait.count({ where: others })) >= MOST_WAITS) return TOO_MANY;

  const staffId = staffChoice === "any" ? null : staffChoice;

  await db.wait.upsert({
    where: { clientId_serviceId_date_part: place },
    create: { ...place, staffId },
    update: { staffId, told: [] },
  });

  return null;
}

export async function removeWait(clientId: string, id: string): Promise<void> {
  await db.wait.deleteMany({ where: { id, clientId } });
}

type FoundWait = { wait: MyWait; fitting: readonly number[] };

function toFoundWait(row: WaitRow, availability: Availability | null | undefined): FoundWait {
  const { id, part, serviceId, staffId, staff, service: saved } = row;
  const date = toIsoDate(row.date);
  const service = availability?.offer.services.find((offered) => offered.id === serviceId);
  const now =
    availability &&
    service &&
    outlook({ ...availability, service, staffChoice: staffId ?? "any" }, { date, part });

  const { starts, fitting } = now?.kind === "free" ? now : { starts: [], fitting: [] };

  return {
    fitting,
    wait: {
      id,
      date,
      part,
      serviceId,
      serviceName: saved.name,
      salon: toSalonInfo(saved.salon),
      staffId,
      staffName: staff?.name ?? null,
      free: starts,
    },
  };
}

async function withFreeStarts(rows: readonly WaitRow[]): Promise<FoundWait[]> {
  const salonIds = [...new Set(rows.map(({ service }) => service.salonId))];
  const loaded = new Map(
    await Promise.all(
      salonIds.map(async (id) => [id, await findAvailability(id)] as const),
    ),
  );

  return rows.map((row) => toFoundWait(row, loaded.get(row.service.salonId)));
}

export async function loadMyWaits(clientId: string): Promise<MyWait[]> {
  const rows = await db.wait.findMany({
    where: { clientId, date: { gte: toDate(clock().date) } },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    include: DETAILS,
  });

  return (await withFreeStarts(rows)).map(({ wait }) => wait);
}

export async function loadWaitingDays(
  salonId: string,
  { from, before }: { from: IsoDate; before: IsoDate },
): Promise<WaitingDay[]> {
  const today = clock().date;
  const rows = await db.wait.findMany({
    where: {
      service: { salonId },
      date: { gte: toDate(from > today ? from : today), lt: toDate(before) },
    },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    include: { service: { select: { name: true } }, staff: { select: { name: true } } },
  });

  return groupWaits(
    rows.map(({ date, clientId, part, service, staff }) => ({
      date: toIsoDate(date),
      clientId,
      part,
      serviceName: service.name,
      staffName: staff?.name ?? null,
    })),
  );
}

type Reader = { name: string; email: string };

function writeFreeSlotEmail({ name, email }: Reader, wait: MyWait) {
  const [start, ...others] = wait.free;
  const subject = `Zwolniło się okienko: ${describeSlot({ date: wait.date, start })}`;

  return {
    to: email,
    subject,
    body: (
      <EmailDocument title={subject}>
        <FreeSlotEmail
          wait={wait}
          clientName={name}
          start={start}
          others={others}
          bookingUrl={siteUrl(slotPath(wait, start))}
          accountUrl={siteUrl("/konto")}
        />
      </EmailDocument>
    ),
  };
}

async function tell({ wait, fitting }: FoundWait, reader: Reader, told: number[]) {
  const { id, free } = wait;
  const isNew = (start: number) => !told.includes(start);
  const hasNews = fitting.some(isNew);

  if (!hasNews && fitting.length === told.length) return false;

  const { count } = await db.wait.updateMany({
    where: { id, told: { equals: told } },
    data: { told: [...fitting] },
  });

  if (count === 0 || !hasNews) return false;

  const newestFirst = [...free.filter(isNew), ...free.filter((start) => !isNew(start))];

  if (await sendEmail(writeFreeSlotEmail(reader, { ...wait, free: newestFirst }))) return true;

  await db.wait.updateMany({ where: { id }, data: { told } });

  return false;
}

export async function tellWaiting(salonId?: string): Promise<number> {
  if (!canSendEmails()) return 0;

  const rows = await db.wait.findMany({
    where: {
      date: { gte: toDate(clock().date) },
      service: { salonId },
      client: { role: "client", emailVerified: true, shared: false },
    },
    orderBy: { createdAt: "asc" },
    include: { ...DETAILS, client: { select: { name: true, email: true } } },
  });
  const waits = await withFreeStarts(rows);
  let sent = 0;

  for (const [index, { client, told }] of rows.entries()) {
    if (await tell(waits[index], client, told)) sent += 1;
  }

  return sent;
}

export function tellWaitingLater(salonId: string): void {
  if (canSendEmails()) after(() => tellWaiting(salonId));
}

export async function updateWaitsAfter(visitId: string): Promise<void> {
  const visit = await db.visit.findUnique({
    where: { id: visitId },
    select: { clientId: true, serviceId: true, date: true, staff: { select: { salonId: true } } },
  });

  if (!visit) return;

  const { clientId, serviceId, date, staff } = visit;

  if (clientId) await db.wait.deleteMany({ where: { clientId, serviceId, date } });

  tellWaitingLater(staff.salonId);
}

export async function removePastWaits(): Promise<void> {
  await db.wait.deleteMany({ where: { date: { lt: toDate(clock().date) } } });
}
