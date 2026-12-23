"use client";

import Link from "next/link";
import type { Dispatch } from "react";
import { SALON } from "@/data/salon";
import type { Availability, Slot } from "./availability";
import type { BookingAction, BookingStart, BookingState, Step } from "./booking-state";
import { DesktopChooser } from "./desktop-chooser";
import { DoneStep } from "./done-step";
import { PaymentStep } from "./payment-step";
import { PhoneChooser } from "./phone-chooser";
import { useBooking } from "./use-booking";

export type ChooserProps = {
  state: BookingState;
  step: Extract<Step, { kind: "choosing" | "conflict" }>;
  pending: boolean;
  onReserve: (slot: Slot) => void;
  dispatch: Dispatch<BookingAction>;
};

type BookingFlowProps = {
  availability: Availability;
  rivalWaiting?: boolean;
};

export function BookingFlow({ availability, rivalWaiting = false }: BookingFlowProps) {
  const [service] = availability.offer.services;

  if (!service) {
    return (
      <>
        <SalonHeader />
        <p className="px-6 py-10 text-[18px]">
          Teraz nie przyjmujemy zapisów przez internet. Zadzwoń albo zajrzyj do nas.
        </p>
      </>
    );
  }

  return <OpenBooking start={{ availability, service }} rivalWaiting={rivalWaiting} />;
}

type OpenBookingProps = { start: BookingStart; rivalWaiting: boolean };

function OpenBooking({ start, rivalWaiting }: OpenBookingProps) {
  const booking = useBooking({ start, rivalWaiting });

  return (
    <>
      <SalonHeader />
      {booking.problem && (
        <p
          role="alert"
          className="mx-auto max-w-[1200px] bg-alarm-soft px-6 py-3 font-semibold text-alarm-ink"
        >
          {booking.problem}
        </p>
      )}
      <CurrentStep booking={booking} />
    </>
  );
}

function CurrentStep({ booking }: { booking: ReturnType<typeof useBooking> }) {
  const { state, dispatch, pending, reserve, release, pay } = booking;
  const { step } = state;

  switch (step.kind) {
    case "paying":
      return (
        <PaymentStep
          reservation={step.reservation}
          contact={state.contact}
          pending={pending}
          onEditContact={(contact) => dispatch({ type: "editContact", contact })}
          onPay={() => pay(step.visitId)}
          onChangeSlot={() => release(step.visitId, step.reservation.slot)}
          onExpire={() => release(step.visitId, null)}
        />
      );

    case "done":
      return (
        <DoneStep reservation={step.reservation} email={state.contact.email} dispatch={dispatch} />
      );

    case "choosing":
    case "conflict": {
      const chooser = { state, step, pending, onReserve: reserve, dispatch };

      return (
        <>
          <PhoneChooser {...chooser} />
          <DesktopChooser {...chooser} />
        </>
      );
    }

    default: {
      const unhandled: never = step;
      return unhandled;
    }
  }
}

function SalonHeader() {
  return (
    <header className="mx-auto hidden max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-5 md:flex">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="display text-[24px] tracking-[-0.01em]">{SALON.name}</span>
        <span className="text-muted">
          {SALON.kind}, {SALON.street}, {SALON.city}
        </span>
      </div>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center font-semibold text-wall underline hover:text-[#2c5f5a]"
      >
        Moje wizyty
      </Link>
    </header>
  );
}
