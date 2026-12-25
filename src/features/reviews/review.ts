import type { Moment } from "@/lib/clock";
import type { IsoDate } from "@/lib/dates";
import { firstNameOf } from "@/lib/names";
import { isRecord } from "@/lib/parse";

export const STARS = [1, 2, 3, 4, 5] as const;
export const LONGEST_REVIEW = 500;

export const READY_REPLIES = [
  "Dziękujemy za miłe słowa i do zobaczenia!",
  "Dziękujemy za szczerą opinię. Poprawimy to przed następną wizytą.",
  "Przepraszamy za tę wizytę. Prosimy o telefon, znajdziemy rozwiązanie.",
] as const;

export type Stars = (typeof STARS)[number];
export type Opinion = { stars: Stars; text: string };
export type AnsweredOpinion = Opinion & { reply: string };
export type Rating = { average: number; count: number };

export type PublishedReview = AnsweredOpinion & {
  id: string;
  author: string;
  date: IsoDate;
  serviceName: string;
  staffName: string;
};

export type SalonReviews = { rating: Rating | null; latest: readonly PublishedReview[] };

type VisitState = { date: IsoDate; end: number; finished: boolean; cancelled: boolean };

export function canReview({ date, end, finished, cancelled }: VisitState, now: Moment): boolean {
  if (cancelled) return false;

  return finished || date < now.date || (date === now.date && end <= now.minute);
}

export function toStars(value: unknown): Stars | null {
  return STARS.find((stars) => stars === value) ?? null;
}

export function parseOpinion(input: unknown): Opinion | null {
  if (!isRecord(input) || typeof input.text !== "string") return null;

  const stars = toStars(input.stars);
  const text = input.text.trim();

  return stars && text.length <= LONGEST_REVIEW ? { stars, text } : null;
}

export function parseReply(input: unknown): string | null {
  const reply = typeof input === "string" ? input.trim() : "";

  return reply && reply.length <= LONGEST_REVIEW ? reply : null;
}

export function isReadyReply(reply: string): boolean {
  return READY_REPLIES.some((ready) => ready === reply);
}

export function awaitsReply({ text, reply }: AnsweredOpinion): boolean {
  return text !== "" && reply === "";
}

export function signReview(name: string | null): string {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];

  if (words.length === 0) return "Klient";

  const initial = words.length > 1 ? words[words.length - 1].charAt(0).toUpperCase() : "";

  return initial ? `${firstNameOf(words[0])} ${initial}.` : words[0];
}

export function formatAverage(average: number): string {
  return average.toFixed(1).replace(".", ",");
}
