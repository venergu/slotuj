"use client";

import Link from "next/link";
import type { Dispatch } from "react";
import { CATEGORY_NAME } from "../salon/category";
import type { SalonInfo } from "../salon/plan";
import { AllSalonsLink, headerLink } from "./all-salons-link";
import type { Availability, Slot } from "./availability";
import type { BookingAction, BookingStart, BookingState, Step } from "./booking-state";
import type { Contact } from "./contact";
import { DesktopChooser } from "./desktop-chooser";
import { DoneStep } from "./done-step";
import { PaymentStep } from "./payment-step";
import { PhoneChooser } from "./phone-chooser";
import { SalonDetails } from "./salon-details";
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
  wantedServiceId?: string;
  rivalWaiting?: boolean;
};

export function BookingFlow(props: BookingFlowProps) {
  const { availability, stripeKey, contact, wantedServiceId, rivalWaiting = false } = props;
  const { salon, services } = availability.offer;
  const wanted = services.find(({ id }) => id === wantedServiceId);
  const service = wanted ?? services[0];

  if (!service) {
    return (
      <>
        <SalonHeader salon={salon} />
        <main className="mx-auto max-w-[1200px] px-5 py-10 md:px-6">
          <h1 className="display text-[38px] leading-none tracking-[-0.03em] md:hidden">
            {salon.name}
          </h1>
          <p className="py-4 text-[18px]">
            Teraz nie przyjmujemy zapisów przez internet. Zadzwoń albo zajrzyj do nas.
          </p>
          <AllSalonsLink />
        </main>
        <SalonDetails {...availability.offer} />
      </>
    );
  }

  return (
    <OpenBooking
      start={{ availability, service, contact, showNearest: wanted !== undefined }}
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
      <SalonHeader salon={booking.state.offer.salon} />
      {booking.problem && booking.state.step.kind !== "paying" && (
        <p
          role="alert"
          className="mx-auto max-w-[1200px] bg-alarm-soft px-6 py-3 font-semibold text-alarm-ink"
        >
          {booking.problem}
        </p>
      )}
      <CurrentStep
        booking={booking}
        stripeKey={stripeKey}
        signedIn={start.contact !== null}
      />
    </>
  );
}

type CurrentStepProps = {
  booking: ReturnType<typeof useBooking>;
  stripeKey: string | null;
  signedIn: boolean;
};

function CurrentStep({ booking, stripeKey, signedIn }: CurrentStepProps) {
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
        <DoneStep
          reservation={step.reservation}
          email={state.contact.email}
          signedIn={signedIn}
          dispatch={dispatch}
        />
      );

    case "choosing":
    case "conflict": {
      const chooser = { state, step, pending, onReserve: reserve, dispatch };

      return (
        <>
          <PhoneChooser {...chooser} />
          <DesktopChooser {...chooser} />
          <SalonDetails {...state.offer} />
        </>
      );
    }

    default: {
      const unhandled: never = step;
      return unhandled;
    }
  }
}

function SalonHeader({ salon }: { salon: SalonInfo }) {
  return (
    <header className="mx-auto hidden max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-5 md:flex">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="display text-[24px] tracking-[-0.01em]">{salon.name}</span>
        <span className="text-muted">
          {CATEGORY_NAME[salon.category]}, {salon.street}, {salon.city}
        </span>
      </div>
      <div className="flex gap-6">
        <AllSalonsLink />
        <Link href="/konto" className={headerLink}>
          Moje wizyty
        </Link>
      </div>
    </header>
  );
}
