"use client";

import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { TextAreaField } from "@/components/field";
import { LONGEST_REVIEW, STARS, type AnsweredOpinion, type Opinion, type Stars } from "./review";
import { Star } from "./stars";

const MEANING: Record<Stars, string> = {
  1: "Źle",
  2: "Słabo",
  3: "W porządku",
  4: "Dobrze",
  5: "Świetnie",
};

type ReviewFormProps = {
  saved: AnsweredOpinion | null;
  starsOnly: boolean;
  pending: boolean;
  problem: string | null;
  onSave: (opinion: Opinion) => void;
  onRemove: () => void;
  onClose: () => void;
};

export function ReviewForm(props: ReviewFormProps) {
  const { saved, starsOnly, pending, problem, onSave, onRemove, onClose } = props;
  const [stars, setStars] = useState(saved?.stars ?? null);
  const [text, setText] = useState(saved?.text ?? "");
  const [missing, setMissing] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();

    if (stars) onSave({ stars, text });
    else setMissing(true);
  }

  return (
    <form
      onSubmit={submit}
      className="mt-3 flex max-w-[520px] flex-col gap-4 rounded-[10px] bg-white p-5"
    >
      <StarPicker value={stars} onChange={setStars} />
      <p role="alert" className="font-semibold text-alarm-ink empty:hidden">
        {missing && !stars ? "Najpierw wybierz liczbę gwiazdek." : problem}
      </p>
      {starsOnly ? (
        <p className="text-muted">
          To konto demo jest wspólne, więc można z niego dać tylko gwiazdki. Na własnym koncie
          dopiszesz też kilka słów.
        </p>
      ) : (
        <TextAreaField
          label="Kilka słów, jeśli chcesz"
          value={text}
          maxLength={LONGEST_REVIEW}
          onChange={(event) => setText(event.target.value)}
        />
      )}
      {saved?.reply && (
        <p className="text-muted">
          Jeśli zmienisz opinię, odpowiedź salonu zniknie, bo dotyczyła poprzedniej wersji.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="submit"
          disabled={pending}
          className={`${buttonClass({ variant: "wall" })} disabled:opacity-60`}
        >
          {saved ? "Zapisz zmiany" : "Dodaj opinię"}
        </button>
        <TextButton disabled={pending} onClick={onClose}>
          Anuluj
        </TextButton>
        {saved && (
          <TextButton disabled={pending} onClick={onRemove}>
            Usuń opinię
          </TextButton>
        )}
      </div>
    </form>
  );
}

type TextButtonProps = { children: string; disabled: boolean; onClick: () => void };

function TextButton({ children, disabled, onClick }: TextButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="min-h-11 font-semibold underline underline-offset-[3px]"
    >
      {children}
    </button>
  );
}

type StarPickerProps = { value: Stars | null; onChange: (stars: Stars) => void };

function StarPicker({ value, onChange }: StarPickerProps) {
  const [pointed, setPointed] = useState<Stars | null>(null);
  const shown = pointed ?? value;

  return (
    <fieldset>
      <legend className="font-semibold">Jak było?</legend>
      <div className="mt-1 flex flex-wrap items-center gap-x-3">
        <div className="-ml-1.5 flex" onPointerLeave={() => setPointed(null)}>
          {STARS.map((stars) => (
            <label
              key={stars}
              onPointerEnter={(event) => event.pointerType === "mouse" && setPointed(stars)}
              className="relative flex size-11 cursor-pointer items-center justify-center rounded-lg has-focus-visible:outline-3 has-focus-visible:outline-focus"
            >
              <input
                type="radio"
                name="stars"
                checked={stars === value}
                onChange={() => onChange(stars)}
                aria-label={`${stars} na 5, ${MEANING[stars].toLowerCase()}`}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
              <Star lit={shown !== null && stars <= shown} className="size-8" />
            </label>
          ))}
        </div>
        <span aria-hidden="true" className="font-semibold">
          {shown && MEANING[shown]}
        </span>
      </div>
    </fieldset>
  );
}
