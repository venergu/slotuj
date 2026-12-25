"use client";

import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { TextAreaField } from "@/components/field";
import { isReadyReply, LONGEST_REVIEW, READY_REPLIES } from "./review";

type ReplyFormProps = {
  saved: string;
  readyOnly: boolean;
  pending: boolean;
  problem: string | null;
  onSave: (reply: string) => void;
  onRemove: () => void;
  onClose: () => void;
};

const textButton = "min-h-11 font-semibold underline underline-offset-[3px]";

export function ReplyForm(props: ReplyFormProps) {
  const { saved, readyOnly, pending, problem, onSave, onRemove, onClose } = props;
  const [reply, setReply] = useState(readyOnly && !isReadyReply(saved) ? "" : saved);
  const [missing, setMissing] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();

    if (reply.trim()) onSave(reply);
    else setMissing(true);
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-[60ch] flex-col gap-3">
      {readyOnly ? (
        <ReadyReplies value={reply} onChange={setReply} />
      ) : (
        <TextAreaField
          label="Twoja odpowiedź, widoczna dla wszystkich"
          value={reply}
          maxLength={LONGEST_REVIEW}
          onChange={(event) => setReply(event.target.value)}
        />
      )}
      <p role="alert" className="font-semibold text-alarm-ink empty:hidden">
        {missing && !reply.trim() ? "Odpowiedź jest jeszcze pusta." : problem}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="submit"
          disabled={pending}
          className={`${buttonClass({ variant: "wall" })} disabled:opacity-60`}
        >
          {saved ? "Zapisz zmiany" : "Opublikuj odpowiedź"}
        </button>
        <button type="button" disabled={pending} onClick={onClose} className={textButton}>
          Anuluj
        </button>
        {saved && (
          <button type="button" disabled={pending} onClick={onRemove} className={textButton}>
            Usuń odpowiedź
          </button>
        )}
      </div>
    </form>
  );
}

type ReadyRepliesProps = { value: string; onChange: (reply: string) => void };

function ReadyReplies({ value, onChange }: ReadyRepliesProps) {
  return (
    <fieldset className="flex flex-col">
      <legend className="font-semibold">Wybierz odpowiedź</legend>
      <p className="mt-1 mb-2 text-muted">
        To konto demo jest wspólne, więc są tu gotowe odpowiedzi. We własnym salonie piszesz własne.
      </p>
      {READY_REPLIES.map((ready) => (
        <label key={ready} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
          <input
            type="radio"
            name="reply"
            checked={ready === value}
            onChange={() => onChange(ready)}
            className="mt-0.5 size-5 flex-none cursor-pointer accent-wall"
          />
          {ready}
        </label>
      ))}
    </fieldset>
  );
}
