import { Cornice } from "@/components/cornice";
import { formatMonth, monthIn, type IsoDate } from "@/lib/dates";
import { nameOf } from "../salon/plan";
import {
  findFreeStaff,
  nearestFreeSlots,
  type Slot,
} from "./availability";
import type { ChooserProps } from "./booking-flow";
import { describeShortSlot, describeSlot, describeStaffAndTime } from "./reservation-text";
import { ReserveButton } from "./reserve-button";
import { SlotGrid } from "./slot-grid";
import { StageHeading } from "./stage-frame";

function describeMonths(days: readonly IsoDate[]): string {
  return [...new Set(days.map(monthIn))].map(formatMonth).join(" i ");
}

export function DesktopChooser(props: ChooserProps) {
  const { state, step, dispatch } = props;
  const slot = step.kind === "choosing" ? step.slot : null;

  return (
    <main className="mx-auto hidden w-full max-w-[1200px] flex-col gap-6 px-6 pt-6 pb-12 md:flex">
      <StageHeading
        heading="Kiedy?"
        lead={`Zapalone okienka są wolne, ${describeMonths(state.offer.days)}`}
      />

      <section aria-label="Wolne terminy">
        <Cornice />
        <div className="mt-1 bg-wall px-[clamp(12px,3vw,32px)] pt-6 pb-7 text-white">
          {step.kind === "conflict" && <ConflictAlert {...props} lost={step.lost} />}
          <SlotGrid
            query={state}
            chosen={slot}
            onSelect={(chosen) => dispatch({ type: "chooseSlot", slot: chosen })}
          />
        </div>
        {step.kind === "choosing" && (
          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t-4 border-mist bg-wall px-[clamp(12px,3vw,32px)] py-[18px] text-white">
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
      <ReserveButton deposit={service.deposit} pending={pending} onReserve={() => onReserve(slot)} />
    </>
  );
}

function ConflictAlert({ state, dispatch, lost }: ChooserProps & { lost: Slot }) {
  return (
    <div
      role="alert"
      className="mb-6 flex flex-col gap-3 rounded-lg bg-white px-5 py-[18px] text-ink"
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
