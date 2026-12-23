"use client";

import Link from "next/link";
import { useReducer, type Dispatch } from "react";
import { SALON } from "@/data/salon";
import {
  bookingReducer,
  initialBooking,
  type BookingAction,
  type BookingState,
  type Step,
} from "./booking-state";
import { DesktopChooser } from "./desktop-chooser";
import { DoneStep } from "./done-step";
import { PaymentStep } from "./payment-step";
import { PhoneChooser } from "./phone-chooser";

export type ChooserProps = {
  state: BookingState;
  step: Extract<Step, { kind: "choosing" | "conflict" }>;
  dispatch: Dispatch<BookingAction>;
};

type BookingFlowProps = { rivalWaiting?: boolean };

export function BookingFlow({ rivalWaiting = false }: BookingFlowProps) {
  const [state, dispatch] = useReducer(bookingReducer, rivalWaiting, initialBooking);

  return (
    <>
      <SalonHeader />
      <CurrentStep state={state} dispatch={dispatch} />
    </>
  );
}

function CurrentStep({ state, dispatch }: Omit<ChooserProps, "step">) {
  const { step } = state;

  switch (step.kind) {
    case "paying":
      return (
        <PaymentStep reservation={step.reservation} contact={state.contact} dispatch={dispatch} />
      );

    case "done":
      return (
        <DoneStep reservation={step.reservation} email={state.contact.email} dispatch={dispatch} />
      );

    case "choosing":
    case "conflict":
      return (
        <>
          <PhoneChooser state={state} step={step} dispatch={dispatch} />
          <DesktopChooser state={state} step={step} dispatch={dispatch} />
        </>
      );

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
