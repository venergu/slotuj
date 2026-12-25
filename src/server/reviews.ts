import {
  canReview,
  signReview,
  toStars,
  type Opinion,
  type PublishedReview,
  type Rating,
  type SalonReviews,
} from "@/features/reviews/review";
import { clock } from "@/lib/clock";
import { toIsoDate } from "@/lib/dates";
import { db } from "./db";
import { BOOKED } from "./visits";

const NOT_YET = "Opinię można dodać dopiero po wizycie.";
const GONE = "Tej wizyty nie można ocenić.";
const SHOWN_REVIEWS = 6;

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

  await db.review.upsert({
    where: { visitId },
    create: { visitId, salonId: visit.staff.salonId, ...data },
    update: data,
  });

  return null;
}

export async function removeReview(clientId: string, visitId: string): Promise<void> {
  await db.review.deleteMany({ where: { visitId, visit: { clientId } } });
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

async function loadLatest(salonId: string): Promise<PublishedReview[]> {
  const rows = await db.review.findMany({
    where: { salonId, text: { not: "" } },
    orderBy: [{ visit: { date: "desc" } }, { createdAt: "desc" }, { visitId: "asc" }],
    take: SHOWN_REVIEWS,
    select: {
      visitId: true,
      stars: true,
      text: true,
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

  return rows.map(({ visitId, stars, text, visit }) => ({
    id: visitId,
    stars: toStars(stars) ?? 1,
    text,
    author: signReview(visit.clientName),
    date: toIsoDate(visit.date),
    serviceName: visit.serviceName,
    staffName: visit.staff.name,
  }));
}

export async function loadSalonReviews(salonId: string): Promise<SalonReviews> {
  const [ratings, latest] = await Promise.all([loadRatings(salonId), loadLatest(salonId)]);

  return { rating: ratings.get(salonId) ?? null, latest };
}
