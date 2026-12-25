"use client";

import { useState } from "react";
import { buttonClass } from "@/components/button";
import { Notice } from "@/components/notice";
import { PanelHeading } from "@/components/panel-heading";
import { formatLongDay } from "@/lib/dates";
import { useSaved } from "@/lib/use-saved";
import { replyToReview, withdrawReply } from "./actions";
import { Reply } from "./reply";
import { ReplyForm } from "./reply-form";
import { awaitsReply, type PublishedReview, type SalonReviews } from "./review";
import { RatingLine, StarRow } from "./stars";

const FILTERS = ["all", "waiting"] as const;

type Filter = (typeof FILTERS)[number];
type PanelReviewsProps = { reviews: SalonReviews; readyOnly: boolean };

export function PanelReviews({ reviews, readyOnly }: PanelReviewsProps) {
  const { data, problem, pending, save, clearProblem } = useSaved(reviews);
  const [filter, setFilter] = useState<Filter>("all");
  const [editedId, setEditedId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const waiting = data.latest.filter(awaitsReply);
  const shown = filter === "all" ? data.latest : waiting;
  const labels: Record<Filter, string> = {
    all: "Wszystkie",
    waiting: `Bez odpowiedzi (${waiting.length})`,
  };

  function edit(id: string | null) {
    setNote(null);
    clearProblem();
    setEditedId(id);
  }

  function change({ id, stars, text }: PublishedReview, reply: string | null) {
    setNote(null);
    save(
      () => (reply === null ? withdrawReply(id) : replyToReview(id, reply, { stars, text })),
      () => {
        setEditedId(null);
        setNote(reply === null ? "Odpowiedź usunięta." : "Odpowiedź jest już na stronie salonu.");
      },
    );
  }

  return (
    <>
      <PanelHeading title="Opinie">
        {data.rating && <RatingLine rating={data.rating} />}
      </PanelHeading>
      <div role="status" className="empty:hidden">
        {note && <Notice tone="good">{note}</Notice>}
      </div>
      {data.latest.length === 0 ? (
        <p className="max-w-[60ch] text-[18px]">
          Nie ma jeszcze żadnej opinii. Klient z kontem może ocenić wizytę, gdy się skończy.
        </p>
      ) : (
        <section aria-label="Opinie klientów" className="rounded-[10px] bg-white px-6 pt-5 pb-2">
          <div role="group" aria-label="Które opinie" className="flex flex-wrap gap-2 pb-4">
            {FILTERS.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === filter}
                onClick={() => setFilter(name)}
                className={`min-h-11 rounded-lg px-4 font-semibold ${name === filter ? "bg-wall text-white" : "bg-mist hover:bg-tint"}`}
              >
                {labels[name]}
              </button>
            ))}
          </div>
          {shown.length === 0 && (
            <p className="border-t border-line-soft py-5">Wszystkie opinie mają już odpowiedź.</p>
          )}
          <ul>
            {shown.map((review) => (
              <li
                key={review.id}
                className="grid gap-x-10 gap-y-4 border-t border-line-soft py-5 lg:grid-cols-2"
              >
                <ReviewText review={review} />
                {review.id === editedId ? (
                  <ReplyForm
                    saved={review.reply}
                    readyOnly={readyOnly}
                    pending={pending}
                    problem={problem}
                    onSave={(reply) => change(review, reply)}
                    onRemove={() => change(review, null)}
                    onClose={() => edit(null)}
                  />
                ) : (
                  <SavedReply review={review} onEdit={() => edit(review.id)} />
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function ReviewText({ review }: { review: PublishedReview }) {
  const { stars, text, author, serviceName, staffName, date } = review;

  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      <StarRow stars={stars} />
      <p className="max-w-[60ch] text-[17px] text-pretty break-words whitespace-pre-line empty:hidden">
        {text}
      </p>
      <p className="text-[15px] text-muted">
        <strong className="text-ink">{author}</strong>, {serviceName}, {staffName}.{" "}
        {formatLongDay(date)}
      </p>
    </div>
  );
}

type SavedReplyProps = { review: PublishedReview; onEdit: () => void };

function SavedReply({ review, onEdit }: SavedReplyProps) {
  if (!review.text) return <p className="text-muted">Same gwiazdki, bez tekstu.</p>;

  if (!review.reply) {
    return (
      <div>
        <button
          type="button"
          aria-label={`Odpowiedz: ${review.author}`}
          onClick={onEdit}
          className={buttonClass({ variant: "outline" })}
        >
          Odpowiedz
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <Reply text={review.reply} />
      <button
        type="button"
        aria-label={`Zmień odpowiedź: ${review.author}`}
        onClick={onEdit}
        className="min-h-11 font-semibold underline underline-offset-[3px]"
      >
        Zmień
      </button>
    </div>
  );
}
