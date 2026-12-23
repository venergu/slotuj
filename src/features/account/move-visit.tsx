"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { buttonClass } from "@/components/button";
import { Cornice } from "@/components/cornice";
import type { MovableVisit } from "@/server/client-visits";
import {
  findFreeStaff,
  isSameSlot,
  whoPerforms,
  type Slot,
  type StaffChoice,
} from "../booking/availability";
import { StaffChoices } from "../booking/choices";
import { describeSlot, describeStaffAndTime } from "../booking/reservation-text";
import { SlotGrid } from "../booking/slot-grid";
import { nameOf } from "../salon/plan";
import { moveMyVisit } from "./visit-actions";

const CONNECTION_PROBLEM = "Brak połączenia z serwerem. Termin się nie zmienił.";

export function MoveVisit({ id, service, staffId, slot, availability }: MovableVisit) {
  const { offer, busy } = availability;
  const [staffChoice, setStaffChoice] = useState<StaffChoice>(staffId);
  const [chosen, setChosen] = useState<Slot | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const query = { offer, busy, service, staffChoice };
  const newStaffId = chosen && findFreeStaff(chosen, query);
  const isUnchanged = chosen !== null && isSameSlot(chosen, slot) && newStaffId === staffId;

  function chooseStaff(choice: StaffChoice) {
    setStaffChoice(choice);
    setProblem(null);

    if (chosen && !findFreeStaff(chosen, { ...query, staffChoice: choice })) setChosen(null);
  }

  function move() {
    setProblem(null);

    startTransition(async () => {
      try {
        setProblem(await moveMyVisit(id, staffChoice, chosen));
      } catch {
        setProblem(CONNECTION_PROBLEM);
      }
    });
  }

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 pt-6 pb-14 md:flex-row md:flex-wrap md:items-start md:gap-x-14 md:px-6">
      <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-7">
        <Link
          href="/konto"
          className="inline-flex min-h-11 items-center self-start font-semibold underline underline-offset-[3px]"
        >
          Moje wizyty
        </Link>
        <div className="flex flex-col gap-3">
          <h1 className="display text-[44px] leading-none tracking-[-0.03em]">Przełóż wizytę</h1>
          <p>
            <strong>{service.name}</strong>, {offer.salon.name}
            <br />
            Teraz: {describeSlot(slot)}, {nameOf(offer.team, staffId)}
          </p>
          {service.deposit > 0 && (
            <p className="text-muted">Zaliczka przechodzi na nowy termin. Nic nie dopłacasz.</p>
          )}
        </div>
        <StaffChoices
          staff={whoPerforms({ offer, service })}
          selected={staffChoice}
          onSelect={chooseStaff}
        />
      </div>

      <section aria-label="Wolne terminy" className="min-w-0 flex-[1.7_1_min(540px,100%)]">
        <Cornice />
        <div className="mt-1 bg-wall px-[clamp(12px,3vw,32px)] pt-6 pb-7 text-white">
          <h2 className="display mb-5 text-[28px] tracking-[-0.02em]">Wybierz nowe okienko</h2>
          <SlotGrid query={query} chosen={chosen} onSelect={setChosen} />
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-wall px-[clamp(12px,3vw,32px)] py-[22px] text-white">
          <div className="flex min-h-14 flex-col justify-center" aria-live="polite">
            {chosen && newStaffId ? (
              <>
                <span className="display text-[26px] leading-[1.15] tracking-[-0.02em]">
                  {describeSlot(chosen)}
                </span>
                <span className="text-hush">
                  {describeStaffAndTime(nameOf(offer.team, newStaffId), service.minutes)}
                </span>
              </>
            ) : (
              <span className="text-[18px]">Kliknij zapalone okienko.</span>
            )}
          </div>
          {chosen && (
            <button
              type="button"
              disabled={pending || isUnchanged}
              onClick={move}
              className={`${buttonClass({ variant: "light", size: "lg" })} disabled:opacity-60`}
            >
              {isUnchanged ? "To obecny termin" : "Przełóż wizytę"}
            </button>
          )}
        </div>
        <p
          role="alert"
          className="mt-3 rounded-lg bg-alarm-soft px-4 py-3 font-semibold text-alarm-ink empty:hidden"
        >
          {problem}
        </p>
      </section>
    </main>
  );
}
