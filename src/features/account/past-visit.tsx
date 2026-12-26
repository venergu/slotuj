"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/button";
import type { Moment } from "@/lib/clock";
import { formatLongDay } from "@/lib/dates";
import { formatTime } from "@/lib/time";
import type { ClientVisit } from "@/server/visits";
import { canReview, type Opinion } from "../reviews/review";
import { ReviewForm } from "../reviews/review-form";
import { Reply } from "../reviews/reply";
import { StarRow } from "../reviews/stars";

type PastVisitProps = {
  visit: ClientVisit;
  now: Moment;
  starsOnly: boolean;
  pending: boolean;
  problem: string | null;
  onReview: (opinion: Opinion | null, close: () => void) => void;
};

function describeStatus({ cancelled, refunded, deposit }: ClientVisit): string {
  if (!cancelled) return "";

  return refunded ? `Odwołana, zwrócono ${deposit} zł` : "Odwołana";
}

function repeatPath({ salon, serviceId, staffId }: ClientVisit): Route {
  const query = new URLSearchParams({ usluga: serviceId, osoba: staffId });

  return `/salon/${salon.id}?${query}` as Route;
}

export function PastVisit(props: PastVisitProps) {
  const { visit, now, starsOnly, pending, problem, onReview } = props;
  const [editing, setEditing] = useState(false);
  const { review, serviceName, staffName, salon, date, start } = visit;
  const close = () => setEditing(false);
  const label = `${serviceName}, ${formatLongDay(date)}`;

  return (
    <li className="flex flex-col border-b border-line-soft py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <span>
          <strong>{serviceName}</strong>, {staffName}, {salon.name}
          <span className="block text-[15px] text-muted">
            {formatLongDay(date)}, {formatTime(start)}
          </span>
          <span className="block text-[15px] text-muted empty:hidden">{describeStatus(visit)}</span>
        </span>
        {!editing && (
          <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {review && <StarRow stars={review.stars} />}
            {canReview(visit, now) && (
              <button
                type="button"
                aria-label={review ? `Zmień opinię: ${label}` : `Oceń wizytę: ${label}`}
                onClick={() => setEditing(true)}
                className={
                  review
                    ? "min-h-11 font-semibold underline underline-offset-[3px]"
                    : buttonClass({ variant: "outline" })
                }
              >
                {review ? "Zmień" : "Oceń wizytę"}
              </button>
            )}
            {visit.repeatable && (
              <Link
                href={repeatPath(visit)}
                aria-label={`Umów ponownie: ${label}`}
                className="inline-flex min-h-11 items-center font-semibold underline underline-offset-[3px]"
              >
                Umów ponownie
              </Link>
            )}
          </span>
        )}
      </div>
      {review?.text && !editing && (
        <p className="mt-1 max-w-[60ch] text-pretty break-words whitespace-pre-line">
          {review.text}
        </p>
      )}
      {review?.reply && !editing && (
        <div className="mt-3 self-start">
          <Reply text={review.reply} />
        </div>
      )}
      {editing && (
        <ReviewForm
          saved={review}
          starsOnly={starsOnly}
          pending={pending}
          problem={problem}
          onSave={(opinion) => onReview(opinion, close)}
          onRemove={() => onReview(null, close)}
          onClose={close}
        />
      )}
    </li>
  );
}
