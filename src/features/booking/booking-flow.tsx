"use client";

import Link from "next/link";
import type { Dispatch } from "react";
import { SALON } from "@/data/salon";
import type { Availability, Slot } from "./availability";
import type { BookingAction, BookingStart, BookingState, Step } from "./booking-state";
import type { Contact } from "./contact";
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
  stripeKey: string | null;
  contact: Contact | null;
  rivalWaiting?: boolean;
};

export function BookingFlow(props: BookingFlowProps) {
  const { availability, stripeKey, contact, rivalWaiting = false } = props;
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

  return (
    <OpenBooking
      start={{ availability, service, contact }}
      stripeKey={stripeKey}
      rivalWaiting={rivalWaiting}
    />
  );
}

type OpenBookingProps = {
  start: BookingStart;
  stripeKey: string | null;
  rivalWaiting: boolean;
};

function OpenBooking({ start, stripeKey, rivalWaiting }: OpenBookingProps) {
  const booking = useBooking({ start, rivalWaiting });

  return (
    <>
      <SalonHeader />
      {booking.problem && booking.state.step.kind !== "paying" && (
        <p
          role="alert"
          className="mx-auto max-w-[1200px] bg-alarm-soft px-6 py-3 font-semibold text-alarm-ink"
        >
          {booking.problem}
        </p>
      )}
      <CurrentStep booking={booking} stripeKey={stripeKey} />
    </>
  );
}

type CurrentStepProps = {
  booking: ReturnType<typeof useBooking>;
  stripeKey: string | null;
};

function CurrentStep({ booking, stripeKey }: CurrentStepProps) {
  const { state, dispatch, pending, problem, reserve, release, pay } = booking;
  const { step } = state;

  switch (step.kind) {
    case "paying":
      return (
        <PaymentStep
          reservation={step.reservation}
          contact={state.contact}
          stripeKey={stripeKey}
          pending={pending}
          refusal={problem}
          onEditContact={(contact) => dispatch({ type: "editContact", contact })}
          onPay={(card) => pay(step.visitId, card)}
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
        href="/konto"
        className="inline-flex min-h-11 items-center font-semibold text-wall underline hover:text-[#2c5f5a]"
      >
        Moje wizyty
      </Link>
    </header>
  );
}
