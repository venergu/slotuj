import { buttonClass } from "@/components/button";
import { Cornice } from "@/components/cornice";
import { dayOfMonth, weekdayOf } from "@/lib/dates";
import { nameOf } from "../salon/plan";
import {
  BOOKING_DAYS,
  findFreeStaff,
  isSameSlot,
  nearestFreeSlots,
  slotStarts,
  whoPerforms,
  type Slot,
} from "./availability";
import type { ChooserProps } from "./booking-flow";
import { ServiceChoices, StaffChoices } from "./choices";
import { describeShortSlot, describeSlot, describeStaffAndTime } from "./reservation-text";
import { SlotWindow } from "./slot-window";

export function DesktopChooser(props: ChooserProps) {
  const { state, step, dispatch } = props;
  const slot = step.kind === "choosing" ? step.slot : null;

  return (
    <main className="mx-auto hidden max-w-[1200px] flex-wrap items-start gap-x-14 gap-y-10 px-6 pt-5 pb-12 md:flex">
      <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-8">
        <h1 className="display text-[52px] leading-none tracking-[-0.03em] text-balance">
          Zarezerwuj wizytę
        </h1>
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

      <section aria-label="Wolne terminy" className="min-w-0 flex-[1.7_1_min(540px,100%)]">
        <Cornice />
        <div className="mt-1 bg-wall px-[clamp(12px,3vw,32px)] pt-6 pb-7 text-white">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="display text-[28px] tracking-[-0.02em]">Wybierz okienko</h2>
            <span className="text-[15px] text-hush">Zapalone jest wolne, styczeń 2027</span>
          </div>
          <SlotGrid {...props} />
          {step.kind === "conflict" && (
            <ConflictAlert {...props} lost={step.lost} />
          )}
        </div>
        {step.kind === "choosing" && (
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-wall px-[clamp(12px,3vw,32px)] py-[22px] text-white">
            {slot ? (
              <ChosenSlot {...props} slot={slot} />
            ) : (
              <span className="flex min-h-14 items-center text-[18px]">
                Kliknij zapalone okienko, żeby wybrać godzinę.
              </span>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

function SlotGrid({ state, step, dispatch }: ChooserProps) {
  const chosen = step.kind === "choosing" ? step.slot : null;
  const starts = slotStarts(state.offer, state.service);

  return (
    <div className="grid grid-cols-6 gap-[clamp(5px,1vw,10px)]">
      {BOOKING_DAYS.map((date) => (
        <div key={date} className="flex flex-col gap-1.5">
          <div className="flex flex-col items-center pb-2 leading-[1.15]">
            <span className="text-[14px] text-hush">{weekdayOf(date).short}</span>
            <span className="display text-[24px]">{dayOfMonth(date)}</span>
          </div>
          {starts.map((start) => {
            const slot = { date, start };

            return (
              <SlotWindow
                key={start}
                slot={slot}
                free={findFreeStaff(slot, state) !== null}
                selected={chosen !== null && isSameSlot(chosen, slot)}
                onSelect={() => dispatch({ type: "chooseSlot", slot })}
                className="h-11 rounded-[7px_7px_2px_2px] text-[15px]"
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

type ChosenSlotProps = Pick<ChooserProps, "state" | "pending" | "onReserve"> & { slot: Slot };

function ChosenSlot({ state, slot, pending, onReserve }: ChosenSlotProps) {
  const { service } = state;
  const staffId = findFreeStaff(slot, state);

  return (
    <>
      <div className="flex flex-col gap-0.5" aria-live="polite">
        <span className="display text-[26px] leading-[1.15] tracking-[-0.02em]">
          {describeSlot(slot)}
        </span>
        {staffId && (
          <span className="text-hush">
            {service.name}, {describeStaffAndTime(nameOf(state.offer.team, staffId), service.minutes)}
          </span>
        )}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => onReserve(slot)}
        className={`${buttonClass({ variant: "light", size: "lg" })} disabled:opacity-60`}
      >
        {service.deposit ? `Przejdź do zaliczki ${service.deposit} zł` : "Przejdź dalej"}
      </button>
    </>
  );
}

function ConflictAlert({ state, dispatch, lost }: ChooserProps & { lost: Slot }) {
  return (
    <div
      role="alert"
      className="mt-5 flex flex-col gap-3 rounded-lg bg-white px-5 py-[18px] text-ink"
    >
      <div>
        <strong className="text-[18px]">Ktoś był o chwilę szybszy.</strong> Termin{" "}
        {describeShortSlot(lost)} jest już zajęty. Nie pobraliśmy żadnej opłaty. Najbliższe wolne
        okienka:
      </div>
      <div className="flex flex-wrap gap-2">
        {nearestFreeSlots(lost, state, 3).map((slot) => (
          <button
            key={`${slot.date}-${slot.start}`}
            type="button"
            onClick={() => dispatch({ type: "chooseSlot", slot })}
            className="min-h-11 rounded-[7px_7px_2px_2px] bg-lamp px-[18px] font-bold"
          >
            {describeShortSlot(slot)}
          </button>
        ))}
      </div>
    </div>
  );
}
