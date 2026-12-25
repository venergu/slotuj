import { formatLongDay } from "@/lib/dates";
import { countOpinions } from "@/lib/polish";
import { Reply } from "./reply";
import { formatAverage, type PublishedReview, type SalonReviews } from "./review";
import { StarRow } from "./stars";

export const REVIEWS_ID = "opinie";

export function SalonReviewsSection({ rating, latest }: SalonReviews) {
  return (
    <section
      id={REVIEWS_ID}
      aria-labelledby={`${REVIEWS_ID}-heading`}
      className="mx-auto max-w-[1200px] px-5 pb-14 md:px-6"
    >
      <div className="flex flex-col gap-6 border-t-[1.5px] border-line pt-10">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <div className="flex flex-col gap-1">
            <h2 id={`${REVIEWS_ID}-heading`} className="text-[18px] font-bold">
              Opinie po wizycie
            </h2>
            <p className="text-muted">
              {rating
                ? "Ocenić salon może tylko ktoś, kto był tu na wizycie."
                : "Nikt jeszcze nie ocenił tego salonu. Można to zrobić po wizycie."}
            </p>
          </div>
          {rating && (
            <p className="flex items-baseline gap-3">
              <span className="sr-only">Średnia ocena</span>
              <span className="display text-[56px] leading-none tracking-[-0.04em] tabular-nums">
                {formatAverage(rating.average)}
              </span>
              <span className="text-muted">na 5, {countOpinions(rating.count)}</span>
            </p>
          )}
        </div>
        <ul className="grid gap-x-10 empty:hidden md:grid-cols-2">
          {latest.map((review) => (
            <Review key={review.id} review={review} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function Review({ review }: { review: PublishedReview }) {
  const { stars, text, reply, author, date, serviceName, staffName } = review;

  return (
    <li className="flex flex-col items-start gap-2 border-t border-line-soft py-5">
      <StarRow stars={stars} />
      <p className="max-w-[60ch] text-[17px] text-pretty break-words whitespace-pre-line">{text}</p>
      <p className="text-[15px] text-muted">
        <strong className="text-ink">{author}</strong>, {serviceName}, {staffName}.{" "}
        {formatLongDay(date)}
      </p>
      {reply && <Reply text={reply} />}
    </li>
  );
}
