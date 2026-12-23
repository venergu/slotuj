import { useState } from "react";
import { dayOfMonth, formatLongDay, weekdayOf } from "@/lib/dates";
import { firstNameOf } from "@/lib/names";
import { formatTime } from "@/lib/time";
import { nameOf } from "../salon/plan";
import { AllSalonsLink } from "./all-salons-link";
import {
  BOOKING_DAYS,
  findFreeStaff,
  freeSlots,
  isSameSlot,
  nearestFreeSlots,
  slotStarts,
  whoPerforms,
  type Slot,
} from "./availability";
import type { ChooserProps } from "./booking-flow";
import { ServiceChoices, StaffChoices } from "./choices";
import { describeSlot } from "./reservation-text";
import { SlotWindow } from "./slot-window";

export function PhoneChooser(props: ChooserProps) {
  const { step } = props;

  if (step.kind === "conflict") {
    return <PhoneConflict {...props} lost={step.lost} />;
  }

  return <PhoneSlots {...props} slot={step.slot} />;
}

type PhoneSlotsProps = Omit<ChooserProps, "step"> & { slot: Slot | null };

function PhoneSlots({ state, slot, pending, onReserve, dispatch }: PhoneSlotsProps) {
  const [date, setDate] = useState(slot?.date ?? freeSlots(state)[0]?.date ?? BOOKING_DAYS[0]);
  const [editing, setEditing] = useState(false);
  const { service } = state;

  return (
    <main className="flex min-h-dvh flex-col md:hidden">
      <div className="flex flex-col gap-3.5 px-5 pt-5 pb-[18px]">
        <div className="-my-2.5 flex items-center justify-between gap-4">
          <span className="font-bold">{state.offer.salon.name}</span>
          <AllSalonsLink />
        </div>
        <h1 className="display text-[38px] leading-none tracking-[-0.03em]">Zarezerwuj wizytę</h1>
        <button
          type="button"
          aria-expanded={editing}
          onClick={() => setEditing(!editing)}
          className="flex min-h-[60px] items-center justify-between gap-3 rounded-lg border-[1.5px] border-line bg-white px-4 py-2 text-left"
        >
          <span className="flex flex-col">
            <strong>
              {service.name}, {service.price} zł
            </strong>
            <span className="text-[14px] text-muted">
              {state.staffChoice === "any" ? "Ktokolwiek" : nameOf(state.offer.team, state.staffChoice)},{" "}
              {service.minutes} min
            </span>
          </span>
          <span className="font-semibold underline underline-offset-[3px]">
            {editing ? "Gotowe" : "Zmień"}
          </span>
        </button>
        {editing && (
          <div className="flex flex-col gap-6 pt-2">
            <ServiceChoices
              services={state.offer.services}
              selected={state.service}
              onSelect={(service) => dispatch({ type: "chooseService", service })}
            />
            <StaffChoices
              staff={whoPerforms(state)}
              selected={state.staffChoice}
              onSelect={(staffChoice) => dispatch({ type: "chooseStaff", staffChoice })}
            />
          </div>
        )}
      </div>

      <div className="h-3 flex-none bg-wall" />
      <section
        aria-label="Wolne terminy"
        className="mt-1 flex flex-1 flex-col gap-4 bg-wall px-4 pt-4 pb-[18px] text-white"
      >
        <div className="grid grid-cols-6 gap-1">
          {BOOKING_DAYS.map((day) => (
            <button
              key={day}
              type="button"
              aria-pressed={day === date}
              onClick={() => setDate(day)}
              className={`flex h-[60px] flex-col items-center justify-center rounded-lg leading-[1.15] ${day === date ? "bg-white text-ink" : ""}`}
            >
              <span className="text-[14px]">{weekdayOf(day).short}</span>
              <span className="display text-[22px]">{dayOfMonth(day)}</span>
            </button>
          ))}
        </div>
        <div className="grid flex-1 auto-rows-[minmax(52px,1fr)] grid-cols-3 gap-2">
          {slotStarts(state.offer, state.service).map((start) => {
            const candidate = { date, start };

            return (
              <SlotWindow
                key={start}
                slot={candidate}
                free={findFreeStaff(candidate, state) !== null}
                selected={slot !== null && isSameSlot(slot, candidate)}
                onSelect={() => dispatch({ type: "chooseSlot", slot: candidate })}
                className="rounded-[8px_8px_2px_2px] text-[18px] font-bold"
              />
            );
          })}
        </div>
      </section>

      <div className="mt-1 flex flex-col gap-3.5 bg-wall px-4 pt-4 pb-7 text-white">
        <span className="display text-[24px] leading-[1.1] tracking-[-0.02em]" aria-live="polite">
          {slot ? describeSlot(slot) : "Wybierz zapalone okienko"}
        </span>
        {slot && (
          <button
            type="button"
            disabled={pending}
            onClick={() => onReserve(slot)}
            className="min-h-14 disabled:opacity-60 rounded-lg bg-white text-[17px] font-bold text-ink"
          >
            {service.deposit ? `Przejdź do zaliczki ${service.deposit} zł` : "Przejdź dalej"}
          </button>
        )}
      </div>
    </main>
  );
}

type PhoneConflictProps = Omit<ChooserProps, "step"> & { lost: Slot };

function PhoneConflict({ state, lost, pending, onReserve, dispatch }: PhoneConflictProps) {
  const whoIsFree =
    state.staffChoice === "any"
      ? "Mamy"
      : `${firstNameOf(nameOf(state.offer.team, state.staffChoice))} ma`;

  return (
    <main className="flex min-h-dvh flex-col gap-6 bg-wall px-5 pt-9 pb-7 text-white md:hidden">
      <div className="display self-start rounded-[32px_32px_4px_4px] bg-white/10 px-6 pt-9 pb-4 text-[72px] leading-none tracking-[-0.05em] text-[#b9c8c5] line-through decoration-[5px]">
        {formatTime(lost.start)}
      </div>
      <div role="alert" className="flex flex-col gap-3">
        <h1 className="display text-[40px] leading-none tracking-[-0.03em] text-balance">
          Ktoś był o chwilę szybszy
        </h1>
        <p className="text-[17px] text-pretty text-hush-strong">
          To okienko właśnie zgasło. Nie pobraliśmy żadnej opłaty. {whoIsFree} jeszcze wolne:
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        {nearestFreeSlots(lost, state, 3).map((slot) => (
          <button
            key={`${slot.date}-${slot.start}`}
            type="button"
            disabled={pending}
            onClick={() => onReserve(slot)}
            className="flex min-h-[72px] items-center justify-between rounded-[12px_12px_3px_3px] bg-lamp px-5 py-2.5 text-ink"
          >
            <span className="font-semibold">{formatLongDay(slot.date)}</span>
            <span className="display text-[32px] tracking-[-0.03em] tabular-nums">
              {formatTime(slot.start)}
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => dispatch({ type: "showAllSlots" })}
        className="mt-auto min-h-[59px] rounded-lg border-[1.5px] border-white font-bold"
      >
        Pokaż wszystkie terminy
      </button>
    </main>
  );
}
