"use client";

import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { Field } from "@/components/field";
import type { IsoDate } from "@/lib/dates";
import { useSaved } from "@/lib/use-saved";
import { describeLeave, type Leave, type LeaveStatus } from "../schedule/schedule";
import { askForLeave, cancelLeave } from "./actions";
import { PhoneFrame } from "./phone-frame";

const STATUS: Record<LeaveStatus, string> = {
  pending: "Czeka na odpowiedź",
  approved: "Zatwierdzony",
  rejected: "Odrzucony",
};

type MyLeaveScreenProps = { name: string; leaves: readonly Leave[]; today: IsoDate };

export function MyLeaveScreen({ name, leaves, today }: MyLeaveScreenProps) {
  const { data, problem, pending, save } = useSaved(leaves);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [note, setNote] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    setNote(null);
    save(
      () => askForLeave(from, to || from),
      () => {
        setFrom("");
        setTo("");
        setNote("Prośba wysłana. Odpowiedź pojawi się tutaj.");
      },
    );
  }

  function withdraw(id: string) {
    setNote(null);
    save(
      () => cancelLeave(id),
      () => setNote("Prośba wycofana."),
    );
  }

  return (
    <PhoneFrame name={name} title="Urlop" today={today} note={problem ?? note}>
      <div className="flex flex-col gap-6 px-5 pb-6">
        <form
          noValidate
          onSubmit={submit}
          className="flex flex-col gap-4 rounded-[10px] bg-white p-4"
        >
          <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-3">
            <Field
              label="Pierwszy dzień"
              type="date"
              min={today}
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
            <Field
              label="Ostatni dzień"
              type="date"
              min={from || today}
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
          <button type="submit" disabled={pending} className={buttonClass({ variant: "wall" })}>
            Poproś o urlop
          </button>
        </form>

        <section className="flex flex-col gap-2">
          <h2 className="text-[18px] font-bold">Twoje prośby</h2>
          {data.length === 0 && <p className="text-muted">Nie masz teraz żadnych próśb o urlop.</p>}
          <ul className="flex flex-col gap-2 empty:hidden">
            {data.map((leave) => (
              <li
                key={leave.id}
                className="flex items-center justify-between gap-4 rounded-[10px] border-[1.5px] border-line bg-white px-4 py-[9px] leading-[1.3]"
              >
                <span className="flex flex-col">
                  <strong>{describeLeave(leave)}</strong>
                  <span className="text-[14px]">{STATUS[leave.status]}</span>
                </span>
                {leave.status === "pending" && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => withdraw(leave.id)}
                    className="min-h-11 font-semibold underline underline-offset-[3px]"
                  >
                    Wycofaj
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PhoneFrame>
  );
}
