import { countOpinions } from "@/lib/polish";
import { formatAverage, STARS, type Rating, type Stars } from "./review";

type StarProps = { lit: boolean; className: string };

export function Star({ lit, className }: StarProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      strokeWidth="1.8"
      strokeLinejoin="round"
      className={`${className} ${lit ? "fill-lamp stroke-wall" : "fill-white stroke-line-strong"}`}
    >
      <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8Z" />
    </svg>
  );
}

export function StarRow({ stars }: { stars: Stars }) {
  return (
    <span role="img" aria-label={`Ocena ${stars} na 5`} className="inline-flex gap-0.5">
      {STARS.map((value) => (
        <Star key={value} lit={value <= stars} className="size-5" />
      ))}
    </span>
  );
}

export function RatingLine({ rating: { average, count } }: { rating: Rating }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Star lit className="size-[18px]" />
      <span className="sr-only">Ocena </span>
      <strong className="tabular-nums">{formatAverage(average)}</strong>
      <span className="text-muted">({countOpinions(count)})</span>
    </span>
  );
}
