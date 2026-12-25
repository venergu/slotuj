import {
  canReview,
  isReadyReply,
  signReview,
  toStars,
  type Opinion,
  type PublishedReview,
  type Rating,
  type SalonReviews,
} from "@/features/reviews/review";
import { clock } from "@/lib/clock";
import { toIsoDate } from "@/lib/dates";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { BOOKED } from "./visits";

const NOT_YET = "Opinię można dodać dopiero po wizycie.";
const GONE = "Tej wizyty nie można ocenić.";
const REVIEW_CHANGED = "Klient właśnie zmienił tę opinię. Przeczytaj ją jeszcze raz.";
const ONLY_READY = "Na wspólnym koncie demo można wybrać tylko gotową odpowiedź.";
const SHOWN_REVIEWS = 6;
const PANEL_REVIEWS = 200;

type Reviewer = { id: string; shared: boolean };

export async function saveReview(
  { id: clientId, shared }: Reviewer,
  visitId: string,
  opinion: Opinion,
): Promise<string | null> {
  const visit = await db.visit.findFirst({
    where: { id: visitId, clientId, ...BOOKED },
    select: {
      date: true,
      endMinute: true,
      finishedAt: true,
      staff: { select: { salonId: true } },
    },
  });

  if (!visit) return GONE;

  const state = {
    date: toIsoDate(visit.date),
    end: visit.endMinute,
    finished: visit.finishedAt !== null,
    cancelled: false,
  };

  if (!canReview(state, clock())) return NOT_YET;

  const data = { stars: opinion.stars, text: shared ? "" : opinion.text };

  const { count } = await db.review.createMany({
    data: { visitId, salonId: visit.staff.salonId, ...data },
    skipDuplicates: true,
  });

  if (count === 0) {
    await db.review.updateMany({
      where: { visitId, OR: [{ stars: { not: data.stars } }, { text: { not: data.text } }] },
      data: { ...data, reply: "" },
    });
  }

  return null;
}

export async function removeReview(clientId: string, visitId: string): Promise<void> {
  await db.review.deleteMany({ where: { visitId, visit: { clientId } } });
}

type Answer = { visitId: string; reply: string; seen: Opinion };

export async function saveReply(
  { salonId, shared }: { salonId: string; shared: boolean },
  { visitId, reply, seen }: Answer,
): Promise<string | null> {
  if (shared && !isReadyReply(reply)) return ONLY_READY;

  const { count } = await db.review.updateMany({
    where: { visitId, salonId, stars: seen.stars, AND: [{ text: seen.text }, { text: { not: "" } }] },
    data: { reply },
  });

  return count === 1 ? null : REVIEW_CHANGED;
}

export async function removeReply(salonId: string, visitId: string): Promise<void> {
  await db.review.updateMany({ where: { visitId, salonId }, data: { reply: "" } });
}

export async function loadRatings(salonId?: string): Promise<Map<string, Rating>> {
  const rows = await db.review.groupBy({
    by: ["salonId"],
    where: { salonId },
    _avg: { stars: true },
    _count: true,
  });

  return new Map(
    rows.map(({ salonId, _avg, _count }) => [
      salonId,
      { average: _avg.stars ?? 0, count: _count },
    ]),
  );
}

type Sign = (clientName: string | null) => string;

async function loadLatest(
  where: Prisma.ReviewWhereInput,
  take: number,
  sign: Sign,
): Promise<PublishedReview[]> {
  const rows = await db.review.findMany({
    where,
    orderBy: [{ visit: { date: "desc" } }, { createdAt: "desc" }, { visitId: "asc" }],
    take,
    select: {
      visitId: true,
      stars: true,
      text: true,
      reply: true,
      visit: {
        select: {
          date: true,
          serviceName: true,
          clientName: true,
          staff: { select: { name: true } },
        },
      },
    },
  });

  return rows.map(({ visitId, stars, text, reply, visit }) => ({
    id: visitId,
    stars: toStars(stars) ?? 1,
    text,
    reply,
    author: sign(visit.clientName),
    date: toIsoDate(visit.date),
    serviceName: visit.serviceName,
    staffName: visit.staff.name,
  }));
}

export async function loadSalonReviews(salonId: string): Promise<SalonReviews> {
  const [ratings, latest] = await Promise.all([
    loadRatings(salonId),
    loadLatest({ salonId, text: { not: "" } }, SHOWN_REVIEWS, signReview),
  ]);

  return { rating: ratings.get(salonId) ?? null, latest };
}

export async function loadPanelReviews(salonId: string): Promise<SalonReviews> {
  const [ratings, latest] = await Promise.all([
    loadRatings(salonId),
    loadLatest({ salonId }, PANEL_REVIEWS, (name) => name ?? "Klient"),
  ]);

  return { rating: ratings.get(salonId) ?? null, latest };
}
